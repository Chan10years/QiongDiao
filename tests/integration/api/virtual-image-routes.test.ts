import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { readdirSync } from "node:fs";
import sharp from "sharp";
import { createVirtualFixture } from "@/tests/helpers/virtual-runtime";
import * as normalization from "@/src/infrastructure/uploads/normalize-image";
const mocks = vi.hoisted(() => ({ runtime: undefined as unknown }));
vi.mock("@/src/infrastructure/virtual/runtime", () => ({ virtualRuntime: () => mocks.runtime }));
import { POST, GET } from "@/app/api/virtual/sessions/[sessionId]/images/route";
let fixture: ReturnType<typeof createVirtualFixture>;
beforeEach(() => {
  fixture = createVirtualFixture();
  mocks.runtime = fixture.runtime;
  fixture.session.state = "SCAN";
  fixture.db.sqlite
    .prepare("UPDATE virtual_sessions SET snapshot_json=? WHERE id=?")
    .run(JSON.stringify(fixture.session), fixture.session.id);
});
afterEach(() => {
  vi.restoreAllMocks();
  fixture.close();
});
const context = () => ({ params: Promise.resolve({ sessionId: fixture.session.id }) });
async function imageRequest(requestId = randomUUID(), version: string | null = "0") {
  const bytes = await sharp({ create: { width: 20, height: 20, channels: 3, background: "#fff" } })
    .jpeg()
    .toBuffer();
  const form = new FormData();
  form.set("requestId", requestId);
  if (version !== null) form.set("expectedVersion", version);
  form.set("file", new File([new Uint8Array(bytes)], "fixture.jpg", { type: "image/jpeg" }));
  return new Request("http://localhost/api/images", { method: "POST", body: form });
}
function imageRows() {
  return fixture.db.sqlite.prepare("SELECT id, object_key AS objectKey FROM virtual_images").all();
}
function files() {
  return readdirSync(fixture.directory).filter((name) => name.endsWith(".jpg"));
}
function expectUnchanged() {
  expect(fixture.repository.get(fixture.session.id)).toEqual(fixture.session);
  expect(imageRows()).toHaveLength(0);
  expect(files()).toHaveLength(0);
  expect(
    fixture.db.sqlite.prepare("SELECT * FROM virtual_requests WHERE response_json IS NULL").all(),
  ).toHaveLength(0);
}
it("commits only the winning concurrent upload, including its file and image row", async () => {
  const requests = await Promise.all([imageRequest(), imageRequest()]);
  const responses = await Promise.all(requests.map((request) => POST(request, context())));
  expect(responses.map((r) => r.status).sort()).toEqual([200, 409]);
  expect(imageRows()).toHaveLength(1);
  expect(files()).toHaveLength(1);
  const saved = fixture.repository.get(fixture.session.id);
  expect(imageRows()[0]).toMatchObject({ id: saved.imageId, objectKey: files()[0] });
});
it("replays a committed upload without writing another file and scopes reads to the session", async () => {
  const requestId = randomUUID();
  const first = await POST(await imageRequest(requestId), context());
  const second = await POST(await imageRequest(requestId), context());
  expect(first.status).toBe(200);
  expect(await second.json()).toEqual(await first.json());
  expect(imageRows()).toHaveLength(1);
  expect(files()).toHaveLength(1);
  const imageId = fixture.repository.get(fixture.session.id).imageId;
  const response = await GET(new Request(`http://localhost/api/images?id=${imageId}`), context());
  expect(response.status).toBe(200);
  expect((await response.arrayBuffer()).byteLength).toBeGreaterThan(0);
  const other = fixture.repository.create(randomUUID(), undefined, fixture.session.experienceId);
  const denied = await GET(new Request(`http://localhost/api/images?id=${imageId}`), {
    params: Promise.resolve({ sessionId: other.id }),
  });
  expect(denied.status).toBe(404);
});
it("compensates the file when the request lease expires during image processing", async () => {
  const normalize = normalization.normalizeImage;
  const now = Date.now();
  vi.spyOn(normalization, "normalizeImage").mockImplementation(async (...args) => {
    const image = await normalize(...args);
    vi.spyOn(Date, "now").mockReturnValue(now + 100000);
    return image;
  });
  const response = await POST(await imageRequest(), context());
  expect(response.status).toBe(409);
  expectUnchanged();
});
it("rolls back the image row and session and removes the file when final response persistence fails", async () => {
  fixture.db.sqlite.exec(
    "CREATE TRIGGER fail_response BEFORE UPDATE OF response_json ON virtual_requests BEGIN SELECT RAISE(ABORT, 'fixture commit failure'); END",
  );
  const response = await POST(await imageRequest(), context());
  expect(response.status).toBe(500);
  expectUnchanged();
});
it.each([null, "", " ", "-1", "0.5", "abc"])(
  "rejects invalid upload version %s before writing",
  async (version) => {
    const response = await POST(await imageRequest(randomUUID(), version), context());
    expect(response.status).toBe(400);
    expectUnchanged();
  },
);
