import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createVirtualFixture, jsonRequest } from "@/tests/helpers/virtual-runtime";
import { unknownAttributes, type Drink } from "@/src/domain/virtual/model";

const mocks = vi.hoisted(() => ({ runtime: undefined as unknown }));
vi.mock("@/src/infrastructure/virtual/runtime", () => ({ virtualRuntime: () => mocks.runtime }));
import { POST } from "@/app/api/virtual/sessions/[sessionId]/recognition/route";
let fixture: ReturnType<typeof createVirtualFixture>;
beforeEach(() => {
  fixture = createVirtualFixture();
  mocks.runtime = fixture.runtime;
});
afterEach(() => fixture.close());
function drink(): Drink {
  return {
    id: randomUUID(),
    name: "测试饮品",
    category: "mixer",
    source: "captured",
    catalogId: null,
    liquid: true,
    alcohol: false,
    abv: 0,
    confirmed: true,
    attributes: unknownAttributes(),
  };
}
function stored(count: number) {
  const s = fixture.session;
  s.state = "SCAN";
  s.imageId = randomUUID();
  s.confirmed = Array.from({ length: count }, drink);
  s.materials = structuredClone(s.confirmed);
  s.candidates = structuredClone(s.confirmed);
  s.draft.portions = s.materials.map((m) => ({ materialId: m.id, amountMl: 0 }));
  fixture.db.sqlite
    .prepare("UPDATE virtual_sessions SET snapshot_json=? WHERE id=?")
    .run(JSON.stringify(s), s.id);
  fixture.db.sqlite
    .prepare("INSERT INTO virtual_images(id,session_id,object_key) VALUES(?,?,?)")
    .run(s.imageId, s.id, "saved.jpg");
  writeFileSync(path.join(fixture.directory, "saved.jpg"), "saved image bytes");
  return s;
}
function recognize(s = fixture.session) {
  return POST(
    jsonRequest({ requestId: randomUUID(), expectedVersion: s.version, imageId: s.imageId }),
    {
      params: Promise.resolve({ sessionId: s.id }),
    },
  );
}
it("rejects 49 confirmed plus 2 newly recognized drinks without changing saved materials or photo", async () => {
  const before = structuredClone(stored(49));
  fixture.runtime.providerFor().recognize = async () => [drink(), drink()];
  const response = await recognize();
  expect(response.status).toBe(400);
  expect((await response.json()).error.message).toContain("50");
  expect(fixture.repository.get(before.id)).toEqual(before);
  expect(fixture.repository.findImage(before.id, before.imageId!)).toBe("saved.jpg");
});
it("allows exactly 50 combined drinks without removing confirmed entries", async () => {
  const before = structuredClone(stored(49));
  const added = drink();
  fixture.runtime.providerFor().recognize = async () => [added];
  expect((await recognize()).status).toBe(200);
  const saved = fixture.repository.get(before.id);
  expect(saved.candidates).toHaveLength(50);
  expect(saved.candidates.slice(0, 49)).toEqual(before.confirmed);
  expect(saved.candidates[49].id).toBe(added.id);
  expect(saved.materials).toEqual(before.materials);
});
it("rejects recognition at the confirmed limit before invoking AI, preserving the snapshot", async () => {
  const before = structuredClone(stored(50));
  fixture.runtime.providerFor().recognize = async () => {
    throw new Error("must not invoke AI when full");
  };
  expect((await recognize()).status).toBe(400);
  expect(fixture.repository.get(before.id)).toEqual(before);
});
it("rejects manual additions at the same 50-item limit, retaining the confirmed list", async () => {
  const before = stored(50);
  before.state = "CONFIRM";
  fixture.db.sqlite
    .prepare("UPDATE virtual_sessions SET snapshot_json=? WHERE id=?")
    .run(JSON.stringify(before), before.id);
  await expect(
    fixture.runtime.service.execute(before.id, "add-drink", {
      requestId: randomUUID(),
      expectedVersion: 0,
      name: "额外饮品",
      liquid: true,
      alcohol: false,
      abv: 0,
    }),
  ).rejects.toMatchObject({ code: "INVALID_REQUEST", status: 400 });
  expect(fixture.repository.get(before.id)).toEqual(before);
});
