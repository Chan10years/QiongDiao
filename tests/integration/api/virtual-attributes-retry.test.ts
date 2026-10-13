import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createVirtualFixture, jsonRequest } from "@/tests/helpers/virtual-runtime";

const mocks = vi.hoisted(() => ({ runtime: undefined as unknown }));
vi.mock("@/src/infrastructure/virtual/runtime", () => ({ virtualRuntime: () => mocks.runtime }));
import { POST } from "@/app/api/virtual/sessions/[sessionId]/[action]/route";

let fixture: ReturnType<typeof createVirtualFixture>;
beforeEach(async () => {
  fixture = createVirtualFixture();
  mocks.runtime = fixture.runtime;
  let s = await fixture.runtime.service.execute(fixture.session.id, "manual", {
    requestId: randomUUID(),
    expectedVersion: 0,
  });
  s = await fixture.runtime.service.execute(s.id, "add-drink", {
    requestId: randomUUID(),
    expectedVersion: s.version,
    name: "测试饮品",
    liquid: true,
    alcohol: false,
    abv: 0,
  });
  s = await fixture.runtime.service.execute(s.id, "ingredients", {
    requestId: randomUUID(),
    expectedVersion: s.version,
    snapshotId: s.snapshotId,
    retainedItemIds: s.candidates.map((d) => d.id),
    edits: [],
    answers: [],
  });
  fixture.session = await fixture.runtime.service.execute(s.id, "material-selection", {
    requestId: randomUUID(),
    expectedVersion: s.version,
    recommendationSetId: s.recommendationSetId,
    selectedCatalogIds: [],
  });
});
afterEach(() => fixture.close());
function request(
  requestId = randomUUID(),
  version = fixture.repository.get(fixture.session.id).version,
) {
  return POST(jsonRequest({ requestId, expectedVersion: version }), {
    params: Promise.resolve({ sessionId: fixture.session.id, action: "estimate-attributes" }),
  });
}
function saveFixture() {
  fixture.db.sqlite
    .prepare("UPDATE virtual_sessions SET snapshot_json=? WHERE id=?")
    .run(JSON.stringify(fixture.session), fixture.session.id);
}
function answer(known: boolean) {
  return {
    items: [
      {
        materialId: fixture.session.materials[0].id,
        color: known ? "#ABCDEF" : null,
        opacity: known ? 0.6 : null,
        flavors: known ? ["甜"] : null,
        basis: known ? ("known_product" as const) : ("unknown" as const),
      },
    ],
  };
}
it("keeps unknown data retryable and a new request fills it after an unknown answer", async () => {
  let known = false;
  fixture.runtime.providerFor().estimateAttributes = async () => answer(known);
  expect((await request()).status).toBe(200);
  expect(fixture.repository.get(fixture.session.id).materials[0].attributes.provenance).toBeNull();
  known = true;
  expect((await request()).status).toBe(200);
  expect(fixture.repository.get(fixture.session.id).materials[0].attributes).toMatchObject({
    color: "#abcdef",
    opacity: 0.6,
    flavors: ["甜"],
    provenance: "ai-attributes:known_product",
  });
});
it("fills partial historical AI data without overwriting any already known field", async () => {
  for (const list of [
    fixture.session.materials,
    fixture.session.confirmed,
    fixture.session.candidates,
  ]) {
    list[0].attributes.color = "#123456";
    list[0].attributes.opacity = 0;
    list[0].attributes.provenance = "ai-attributes:known_category";
  }
  saveFixture();
  fixture.runtime.providerFor().estimateAttributes = async () => answer(true);
  expect((await request()).status).toBe(200);
  const saved = fixture.repository.get(fixture.session.id);
  for (const list of [saved.materials, saved.confirmed, saved.candidates])
    expect(list[0].attributes).toMatchObject({ color: "#123456", opacity: 0, flavors: ["甜"] });
});
it("normalizes old all-unknown completion markers on a copy, leaving database bytes unchanged", () => {
  for (const list of [
    fixture.session.materials,
    fixture.session.confirmed,
    fixture.session.candidates,
  ])
    list[0].attributes.provenance = "ai-attributes:unknown";
  saveFixture();
  const raw = fixture.db.sqlite
    .prepare("SELECT snapshot_json FROM virtual_sessions WHERE id=?")
    .pluck();
  const before = raw.get(fixture.session.id);
  expect(fixture.repository.get(fixture.session.id).materials[0].attributes.provenance).toBeNull();
  expect(raw.get(fixture.session.id)).toBe(before);
});
it("preserves all snapshots on AI failure and permits a later successful retry", async () => {
  fixture.runtime.providerFor().estimateAttributes = async () => {
    throw new Error("external failure");
  };
  const before = fixture.repository.get(fixture.session.id);
  expect((await request()).status).toBe(500);
  expect(fixture.repository.get(fixture.session.id)).toEqual(before);
  fixture.runtime.providerFor().estimateAttributes = async () => answer(true);
  expect((await request()).status).toBe(200);
  expect(fixture.repository.get(fixture.session.id).materials[0].attributes.flavors).toEqual([
    "甜",
  ]);
});
it("replays a completed request and does not ask AI to replace complete data", async () => {
  let attempts = 0;
  fixture.runtime.providerFor().estimateAttributes = async () => {
    attempts++;
    if (attempts > 1) throw new Error("complete data must not be processed again");
    return answer(true);
  };
  const key = randomUUID();
  const first = await request(key, fixture.session.version);
  const replay = await request(key, fixture.session.version);
  expect(await replay.json()).toEqual(await first.json());
  expect((await request()).status).toBe(200);
  expect(fixture.repository.get(fixture.session.id).materials[0].attributes.color).toBe("#abcdef");
});
