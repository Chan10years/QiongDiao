import { afterEach, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { createDatabase, type DatabaseHandle } from "@/src/infrastructure/db/client";
import { ExperienceStore } from "@/src/infrastructure/virtual/experience-store";
import { DrizzleVirtualRepository } from "@/src/infrastructure/virtual/repository";
import { VirtualSessionService } from "@/src/application/virtual/session-service";
import { drinkCatalog } from "@/src/domain/virtual/catalog";
import type { DrinkRecipe } from "@/src/domain/agriculture/experience";
import type { VirtualSession } from "@/src/domain/virtual/model";
let db: DatabaseHandle;
afterEach(() => db?.close());
it("synthetic verified recipe merges catalog IDs, preserves own drinks, confirms replacement and checks capacity", async () => {
  db = createDatabase(":memory:");
  db.applyMigrations();
  const store = new ExperienceStore(db.db);
  const exp = store.create();
  // Fixture only: this is not a published drink recipe or a grant available through HTTP.
  exp.liquidIds = ["hainan-coffee", "hainan-tea"];
  exp.recipeIds = ["fixture"];
  db.sqlite
    .prepare("UPDATE experience_sessions SET snapshot_json=? WHERE id=?")
    .run(JSON.stringify(exp), exp.id);
  const recipes: DrinkRecipe[] = [
    {
      id: "fixture",
      name: "测试夹具",
      verified: true,
      sourceUrl: "https://example.com/test-fixture",
      portions: [
        { catalogId: "hainan-coffee", amountMl: 80 },
        { catalogId: "hainan-tea", amountMl: 120 },
      ],
      steps: ["测试"],
    },
  ];
  const repo = new DrizzleVirtualRepository(db.db, recipes);
  const service = new VirtualSessionService(
    repo,
    {
      recognize: async () => [],
      estimateAttributes: async () => ({ items: [] }),
      propose: async () => {
        throw Error("unused");
      },
    },
    drinkCatalog,
    recipes,
  );
  let s = repo.create(randomUUID(), undefined, exp.id);
  const call = async (action: string, body = {}) => {
    s = await service.execute(s.id, action, {
      requestId: randomUUID(),
      expectedVersion: s.version,
      ...body,
    });
    return s;
  };
  await call("manual");
  await call("add-drink", { name: "手边液体", liquid: true, alcohol: false, abv: 0 });
  const own = s.candidates[0].id;
  await call("ingredients", {
    snapshotId: s.snapshotId,
    retainedItemIds: [own],
    edits: [],
    answers: [],
  });
  await call("material-selection", {
    recommendationSetId: s.recommendationSetId,
    selectedCatalogIds: ["hainan-coffee"],
  });
  await call("mix-draft", {
    cupId: "straight_300",
    preferences: null,
    portions: s.materials.map((m) => ({ materialId: m.id, amountMl: 30 })),
  });
  await expect(call("load-recipe", { recipeId: "fixture" })).rejects.toMatchObject({
    code: "DRAFT_REPLACEMENT_REQUIRED",
  });
  await call("load-recipe", { recipeId: "fixture", replaceDraft: true });
  expect(s.recipeId).toBe("fixture");
  expect(s.materials).toHaveLength(3);
  expect(s.draft.portions.find((p) => p.materialId === own)?.amountMl).toBe(0);
  expect(s.draft.portions.map((p) => p.amountMl)).toEqual([0, 80, 120]);
  await call("load-recipe", { recipeId: "fixture", replaceDraft: true });
  expect(s.materials).toHaveLength(3);
  await call("simulations", { draftVersion: s.draft.version });
  expect(s.result?.totalMl).toBe(200);
  expect(s.result?.portions).toEqual(s.draft.portions);
  await call("navigate", { target: "WORKBENCH" });
  recipes[0].portions[0].amountMl = 350;
  await expect(
    call("load-recipe", { recipeId: "fixture", replaceDraft: true }),
  ).rejects.toMatchObject({ code: "CAPACITY_EXCEEDED" });
  expect((repo.get(s.id) as VirtualSession).draft.portions.map((p) => p.amountMl)).toEqual([
    0, 80, 120,
  ]);
});
