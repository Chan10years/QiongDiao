import { afterEach, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { createDatabase, type DatabaseHandle } from "@/src/infrastructure/db/client";
import { ExperienceStore } from "@/src/infrastructure/virtual/experience-store";
import { DrizzleVirtualRepository } from "@/src/infrastructure/virtual/repository";
import { VirtualSessionService } from "@/src/application/virtual/session-service";
import { drinkRecipes, normalizePandanProgress } from "@/src/domain/agriculture/experience";
import type { VirtualSession } from "@/src/domain/virtual/model";
let db: DatabaseHandle;
it("moves old ready ingredients to workbench without resetting partial progress", () => {
  const base = {
    id: "old",
    progress: { pandan: 6 },
    completed: [],
    liquidIds: ["hainan-pandan-liquid", "hainan-coconut-milk"],
    recipeIds: [],
    flowVersions: { pandan: 1 },
  };
  const ready = normalizePandanProgress(base);
  expect(ready.completed).toContain("pandan");
  expect(ready.recipeIds).toEqual(["pandan-coconut"]);
  expect(ready.liquidIds).toEqual(base.liquidIds);
  const partial = normalizePandanProgress({
    ...base,
    progress: { pandan: 4 },
    liquidIds: ["hainan-pandan-liquid"],
  });
  expect(partial.progress.pandan).toBe(4);
  expect(partial.recipeIds).toEqual([]);
});
afterEach(() => db?.close());
function setup() {
  db = createDatabase(":memory:");
  db.applyMigrations();
  const store = new ExperienceStore(db.db),
    experience = store.create();
  const repo = new DrizzleVirtualRepository(db.db);
  const service = new VirtualSessionService(repo, {
    recognize: async () => [],
    estimateAttributes: async () => ({ items: [] }),
    propose: async () => {
      throw Error("unused");
    },
  });
  const call = (s: VirtualSession, action: string, body: object = {}) =>
    service.execute(s.id, action, { requestId: randomUUID(), expectedVersion: s.version, ...body });
  return { store, experience, repo, call };
}
it("grants ingredients at scenes 3/6 and recipe at 6; rejects skips and isolates sessions", async () => {
  const { store, experience: e, repo, call } = setup();
  for (let step = 0; step < 6; step++) {
    expect(() => store.advance(e.id, "pandan", step + 1)).toThrow(/顺序/);
    const value = store.advance(e.id, "pandan", step);
    expect(value.progress.pandan).toBe(step + 1);
    expect(value.liquidIds).toEqual(
      step < 2
        ? []
        : step < 5
          ? ["hainan-pandan-liquid"]
          : ["hainan-pandan-liquid", "hainan-coconut-milk"],
    );
    expect(value.recipeIds).toEqual(step < 5 ? [] : ["pandan-coconut"]);
    expect(store.get(e.id)).toEqual(value);
    if (step < 5)
      await expect(
        call(repo.create(randomUUID(), undefined, e.id), "load-recipe", {
          recipeId: "pandan-coconut",
        }),
      ).rejects.toMatchObject({ code: "RECIPE_LOCKED" });
    if (step === 2) {
      let s = repo.create(randomUUID(), undefined, e.id);
      s = await call(s, "material-selection", {
        recommendationSetId: s.recommendationSetId,
        selectedCatalogIds: ["hainan-pandan-liquid"],
      });
      expect(s.materials.map((m) => m.catalogId)).toContain("hainan-pandan-liquid");
    }
  }
  const earned = store.get(e.id);
  for (let step = 0; step < 6; step++) expect(store.advance(e.id, "pandan", step)).toEqual(earned);
  expect(store.create().liquidIds).toEqual([]);
});
it("legacy placeholder cannot grant new completion; unrelated progress and raw snapshot remain intact", () => {
  const { store, experience: e } = setup();
  const old = {
    ...e,
    progress: { tea: 1, pandan: 4 },
    completed: ["coffee", "pandan"],
    liquidIds: ["hainan-coffee", "hainan-pandan-liquid"],
    recipeIds: ["pandan-coconut"],
    flowVersions: { tea: 2, coffee: 2, lychee: 2 },
  };
  db.sqlite
    .prepare("UPDATE experience_sessions SET snapshot_json=? WHERE id=?")
    .run(JSON.stringify(old), e.id);
  const read = store.get(e.id);
  expect(read.progress).toEqual({ tea: 1, pandan: 0 });
  expect(read.completed).toEqual(["coffee"]);
  expect(read.liquidIds).toEqual(["hainan-coffee"]);
  expect(read.recipeIds).toEqual([]);
  expect(
    db.sqlite.prepare("SELECT snapshot_json FROM experience_sessions WHERE id=?").get(e.id),
  ).toEqual({ snapshot_json: JSON.stringify(old) });
  expect(store.advance(e.id, "pandan", 0).flowVersions?.pandan).toBe(2);
});
it("loads 120+120 into 300 ml, preserves confirmation/dedup/capacity and snapshots provenance", async () => {
  const { store, experience: e, repo, call } = setup();
  for (let step = 0; step < 6; step++) store.advance(e.id, "pandan", step);
  let s = repo.create(randomUUID(), "pandan", e.id);
  s = await call(s, "load-recipe", { recipeId: "pandan-coconut" });
  expect(s.draft.cupId).toBe("straight_300");
  expect(s.draft.portions.map((p) => p.amountMl)).toEqual([120, 120]);
  await expect(call(s, "load-recipe", { recipeId: "pandan-coconut" })).rejects.toMatchObject({
    code: "DRAFT_REPLACEMENT_REQUIRED",
  });
  s = await call(s, "load-recipe", { recipeId: "pandan-coconut", replaceDraft: true });
  expect(s.materials).toHaveLength(2);
  s = await call(s, "mix-draft", {
    cupId: "straight_300",
    preferences: null,
    portions: s.draft.portions.map((p) => ({ ...p, amountMl: 200 })),
  });
  await expect(call(s, "simulations", { draftVersion: s.draft.version })).rejects.toMatchObject({
    code: "CAPACITY_EXCEEDED",
  });
  s = await call(s, "load-recipe", { recipeId: "pandan-coconut", replaceDraft: true });
  s = await call(s, "simulations", { draftVersion: s.draft.version });
  expect(s.result?.totalMl).toBe(240);
  expect(s.result?.referenceRecipe?.sourceNote).toContain("未经实饮验证");
  expect(s.result?.referenceRecipe?.sourceUrl).toBe(drinkRecipes[0].sourceUrl);
});
