import { afterEach, expect, it } from "vitest";
import { createDatabase, type DatabaseHandle } from "@/src/infrastructure/db/client";
import { ExperienceStore } from "@/src/infrastructure/virtual/experience-store";
import { pandanFlow, type PandanPart } from "@/src/domain/agriculture/pandan-flow";

let db: DatabaseHandle;
afterEach(() => db?.close());
function setup() {
  db = createDatabase(":memory:");
  db.applyMigrations();
  const store = new ExperienceStore(db.db);
  return { store, id: store.create().id };
}
function finish(store: ExperienceStore, id: string, part: PandanPart) {
  for (let i = 0; i < pandanFlow[part].length; i++) store.advancePandan(id, part, i);
}
it.each(["pandan", "coconut"] as const)("either ingredient can be made first: %s", (first) => {
  const { store, id } = setup();
  expect(() => store.advancePandan(id, "blend", 0)).toThrow(/先完成/);
  expect(() => store.advancePandan(id, first, 1)).toThrow(/当前工序/);
  finish(store, id, first);
  expect(store.get(id).completed).toEqual([]);
  expect(store.get(id).liquidIds).toEqual([]);
  expect(() => store.advancePandan(id, "blend", 0)).toThrow(/先完成/);
  finish(store, id, first === "pandan" ? "coconut" : "pandan");
  expect(store.get(id).liquidIds).toEqual([]);
  finish(store, id, "blend");
  const done = store.get(id);
  expect(done.completed).toEqual(["pandan"]);
  expect(done.liquidIds).toEqual(["hainan-pandan-liquid", "hainan-coconut-milk"]);
  expect(done.recipeIds).toEqual([]); // The user supplied a process, not a measured mixing recipe.
  expect(store.advancePandan(id, "blend", pandanFlow.blend.length - 1)).toEqual(done);
  expect(store.advancePandan(id, first, 0)).toEqual(done);
});
it("resumes independent branches and rejects skipping their remaining steps", () => {
  const { store, id } = setup();
  store.advancePandan(id, "pandan", 0);
  store.advancePandan(id, "coconut", 0);
  expect(store.get(id).pandan).toEqual({ version: 1, pandan: 1, coconut: 1, blend: 0 });
  const anotherReader = new ExperienceStore(db.db);
  expect(anotherReader.get(id).pandan?.pandan).toBe(1);
  expect(() => anotherReader.advancePandan(id, "pandan", 3)).toThrow(/当前工序/);
});
