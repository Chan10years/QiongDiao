import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import sharp from "sharp";
import { createVirtualFixture, jsonRequest } from "@/tests/helpers/virtual-runtime";
import { createDatabase } from "@/src/infrastructure/db/client";
import { DrizzleVirtualRepository } from "@/src/infrastructure/virtual/repository";
import { unknownAttributes, VirtualError, type VirtualSession } from "@/src/domain/virtual/model";

const mocks = vi.hoisted(() => ({ runtime: undefined as unknown }));
vi.mock("@/src/infrastructure/virtual/runtime", () => ({ virtualRuntime: () => mocks.runtime }));
import { POST as command } from "@/app/api/virtual/sessions/[sessionId]/[action]/route";
import { POST as farm } from "@/app/api/virtual/experiences/route";
import { POST as upload, GET as image } from "@/app/api/virtual/sessions/[sessionId]/images/route";
import { POST as recognize } from "@/app/api/virtual/sessions/[sessionId]/recognition/route";
import { GET as refresh } from "@/app/api/virtual/sessions/[sessionId]/route";
let fixture: ReturnType<typeof createVirtualFixture>;
beforeEach(() => {
  fixture = createVirtualFixture();
  mocks.runtime = fixture.runtime;
});
afterEach(() => fixture.close());
const context = (s: VirtualSession) => ({ params: Promise.resolve({ sessionId: s.id }) });
async function call(s: VirtualSession, action: string, payload: object = {}) {
  const response = await command(
    jsonRequest({ requestId: randomUUID(), expectedVersion: s.version, ...payload }),
    {
      params: Promise.resolve({ sessionId: s.id, action }),
    },
  );
  expect(response.status).toBe(200);
  return (await response.json()).data as VirtualSession;
}
async function restored(s: VirtualSession) {
  const response = await refresh(new Request("http://localhost/api"), context(s));
  expect(response.status).toBe(200);
  const fresh = (await response.json()).data as VirtualSession;
  const reopened = createDatabase(fixture.env.DATABASE_PATH);
  try {
    expect(new DrizzleVirtualRepository(reopened.db).get(s.id)).toEqual(fresh);
  } finally {
    reopened.close();
  }
  return fresh;
}
it.each(["coffee", "tea", "lychee"])(
  "persists %s progress and unlocks only after three completed steps",
  async (origin) => {
    const session = fixture.session;
    const liquidId = `hainan-${origin}`;
    const locked = await command(
      jsonRequest({
        requestId: randomUUID(),
        expectedVersion: 0,
        recommendationSetId: session.recommendationSetId,
        selectedCatalogIds: [liquidId],
      }),
      {
        params: Promise.resolve({ sessionId: session.id, action: "material-selection" }),
      },
    );
    expect(locked.status).toBe(400);
    for (const step of [0, 1, 2]) {
      const response = await farm(
        jsonRequest({ id: session.experienceId, originId: origin, step }),
      );
      expect(response.status).toBe(200);
      const { data } = await response.json();
      expect(data.progress[origin]).toBe(step + 1);
      expect(data.liquidIds).toEqual(step === 2 ? [liquidId] : []);
      const read = await farm(jsonRequest({ id: session.experienceId }));
      expect((await read.json()).data).toEqual(data);
    }
    const replay = await farm(jsonRequest({ id: session.experienceId, originId: origin, step: 2 }));
    expect((await replay.json()).data.liquidIds).toEqual([liquidId]);
    expect(
      (await farm(jsonRequest({ id: session.experienceId, originId: origin, step: 3 }))).status,
    ).toBe(409);
    const separate = fixture.runtime.experiences.create();
    expect(separate.liquidIds).toEqual([]);
    let s = await call(session, "navigate", { target: "CONFIRM" });
    s = await call(s, "navigate", { target: "LOCAL_SELECTION" });
    s = await call(s, "material-selection", {
      recommendationSetId: s.recommendationSetId,
      selectedCatalogIds: [liquidId],
    });
    s = await call(s, "mix-draft", {
      cupId: "straight_300",
      preferences: null,
      portions: [{ materialId: liquidId, amountMl: 150 }],
    });
    s = await call(s, "simulations", { draftVersion: s.draft.version });
    expect(s.result).toMatchObject({
      totalMl: 150,
      cup: { capacityMl: 300 },
      portions: [{ materialId: liquidId, amountMl: 150 }],
    });
    expect(s.result?.materials.map((m) => m.id)).toEqual([liquidId]);
    expect((await restored(s)).result).toEqual(s.result);
  },
);
it("restores the real photo, confirmed liquids, draft and immutable result after failures and fresh reads", async () => {
  let s = await call(fixture.session, "navigate", { target: "SCAN" });
  const bytes = await sharp({ create: { width: 12, height: 12, channels: 3, background: "#fff" } })
    .jpeg()
    .toBuffer();
  const form = new FormData();
  form.set("requestId", randomUUID());
  form.set("expectedVersion", String(s.version));
  form.set("file", new File([new Uint8Array(bytes)], "photo.jpg", { type: "image/jpeg" }));
  const uploaded = await upload(
    new Request("http://localhost/api", { method: "POST", body: form }),
    context(s),
  );
  expect(uploaded.status).toBe(200);
  s = (await uploaded.json()).data;
  const requestId = randomUUID();
  const recognizeRequest = () =>
    jsonRequest({ requestId, expectedVersion: s.version, imageId: s.imageId });
  fixture.runtime.providerFor().recognize = async () => {
    throw new VirtualError("PROVIDER_UNAVAILABLE", "fixture unavailable", 503);
  };
  expect((await recognize(recognizeRequest(), context(s))).status).toBe(503);
  expect(await restored(s)).toEqual(s);
  const photo = await image(new Request(`http://localhost/api?id=${s.imageId}`), context(s));
  expect(photo.status).toBe(200);
  expect((await photo.arrayBuffer()).byteLength).toBeGreaterThan(0);
  const milk = {
    id: randomUUID(),
    name: "测试椰奶",
    source: "captured" as const,
    category: "mixer" as const,
    catalogId: null,
    confirmed: false,
    liquid: true,
    alcohol: false,
    abv: 0,
    attributes: { ...unknownAttributes(), color: "#ffffff", opacity: 0.9, flavors: ["椰香"] },
  };
  fixture.runtime.providerFor().recognize = async () => [milk];
  const recognized = await recognize(recognizeRequest(), context(s));
  expect(recognized.status).toBe(200);
  s = (await recognized.json()).data;
  s = await call(s, "ingredients", {
    snapshotId: s.snapshotId,
    retainedItemIds: [milk.id],
    edits: [],
    answers: [],
  });
  s = await call(s, "material-selection", {
    recommendationSetId: s.recommendationSetId,
    selectedCatalogIds: [],
  });
  s = await call(s, "mix-draft", {
    cupId: "short_200",
    preferences: null,
    portions: [{ materialId: milk.id, amountMl: 180 }],
  });
  expect((await restored(s)).draft).toEqual(s.draft);
  const before = structuredClone(s);
  fixture.runtime.providerFor().propose = async () => {
    throw new VirtualError("PROVIDER_UNAVAILABLE", "fixture unavailable", 503);
  };
  const failed = await command(
    jsonRequest({
      requestId: randomUUID(),
      expectedVersion: s.version,
      draftVersion: s.draft.version,
    }),
    {
      params: Promise.resolve({ sessionId: s.id, action: "mix-proposals" }),
    },
  );
  expect(failed.status).toBe(503);
  expect(await restored(s)).toEqual(before);
  s = await call(s, "simulations", { draftVersion: s.draft.version });
  expect(s.result).toMatchObject({
    totalMl: 180,
    cup: { capacityMl: 200 },
    portions: [{ materialId: milk.id, amountMl: 180 }],
  });
  expect(s.result?.materials.map((m) => m.id)).toEqual([milk.id]);
  expect(s.imageId).toBe(before.imageId);
  expect((await restored(s)).result).toEqual(s.result);
});
