import { afterEach, expect, it } from "vitest";
import { createDatabase, type DatabaseHandle } from "@/src/infrastructure/db/client";
import { ExperienceStore } from "@/src/infrastructure/virtual/experience-store";

let db: DatabaseHandle;
afterEach(() => db?.close());
function setup(progress = 0, completed = false) {
  db = createDatabase(":memory:");
  db.applyMigrations();
  const store = new ExperienceStore(db.db),
    old = store.create();
  old.progress = { tea: progress, coffee: 2 };
  old.flowVersions = { coffee: 2, lychee: 2 };
  if (completed) {
    old.completed = ["tea"];
    old.liquidIds = ["hainan-tea"];
  }
  db.sqlite
    .prepare("UPDATE experience_sessions SET snapshot_json=? WHERE id=?")
    .run(JSON.stringify(old), old.id);
  return { store, old };
}
it.each([1, 2, 3, 4])(
  "resets old incomplete tea progress %s without altering other farms or stored snapshots",
  (progress) => {
    const { store, old } = setup(progress);
    expect(store.get(old.id).progress).toEqual({ tea: 0, coffee: 2 });
    const row = db.sqlite
      .prepare("SELECT snapshot_json FROM experience_sessions WHERE id=?")
      .get(old.id) as { snapshot_json: string };
    expect(JSON.parse(row.snapshot_json).progress.tea).toBe(progress);
    expect(() => store.advance(old.id, "tea", 2)).toThrow(/顺序/);
    expect(store.advance(old.id, "tea", 0).progress.tea).toBe(1);
    expect(store.get(old.id).progress.tea).toBe(1);
    expect(store.advance(old.id, "tea", 1).liquidIds).toEqual([]);
    const result = store.advance(old.id, "tea", 2);
    expect(result.liquidIds).toEqual(["hainan-tea"]);
    expect(store.advance(old.id, "tea", 2).liquidIds).toEqual(["hainan-tea"]);
  },
);
it("preserves completed legacy tea unlocks through replay", () => {
  const { store, old } = setup(5, true);
  expect(store.get(old.id).progress.tea).toBe(3);
  for (let step = 0; step < 3; step++)
    expect(store.advance(old.id, "tea", step).liquidIds).toEqual(["hainan-tea"]);
});
