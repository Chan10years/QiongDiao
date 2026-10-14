import { afterEach, expect, it } from "vitest";
import { createDatabase, type DatabaseHandle } from "@/src/infrastructure/db/client";
import { ExperienceStore } from "@/src/infrastructure/virtual/experience-store";

let db: DatabaseHandle;
afterEach(() => db?.close());
function setup(origin: string, progress: number, completed = false, current = false) {
  db = createDatabase(":memory:");
  db.applyMigrations();
  const store = new ExperienceStore(db.db),
    value = store.create();
  value.progress = { [origin]: progress, tea: 1, pandan: 2 };
  value.flowVersions = { tea: 2, pandan: 1, ...(current ? { [origin]: 2 } : {}) };
  if (completed) {
    value.completed = [origin];
    value.liquidIds = [`hainan-${origin}`];
  }
  db.sqlite
    .prepare("UPDATE experience_sessions SET snapshot_json=? WHERE id=?")
    .run(JSON.stringify(value), value.id);
  return { store, id: value.id };
}
for (const origin of ["coffee", "lychee"]) {
  it.each([0, 1, 2, 3, 4])(
    `${origin}: legacy incomplete progress %s restarts without granting materials`,
    (progress) => {
      const { store, id } = setup(origin, progress);
      expect(store.get(id).progress).toMatchObject({ [origin]: 0, tea: 1, pandan: 2 });
      expect(store.get(id).liquidIds).toEqual([]);
      expect(() => store.advance(id, origin, 2)).toThrow(/顺序/);
      expect(store.advance(id, origin, 0).progress[origin]).toBe(1);
      expect(store.get(id).progress[origin]).toBe(1);
      expect(store.advance(id, origin, 1).liquidIds).toEqual([]);
      expect(store.advance(id, origin, 2).liquidIds).toEqual([`hainan-${origin}`]);
      expect(store.advance(id, origin, 2).liquidIds).toEqual([`hainan-${origin}`]);
      expect(store.get(id).completed).toEqual([origin]);
    },
  );
  it(`${origin}: completed legacy run and replay retain exactly one unlock`, () => {
    const { store, id } = setup(origin, 5, true);
    expect(store.get(id).progress[origin]).toBe(3);
    for (let i = 0; i < 3; i++)
      expect(store.advance(id, origin, i).liquidIds).toEqual([`hainan-${origin}`]);
  });
  it(`${origin}: new flow resumes without resetting`, () => {
    const { store, id } = setup(origin, 2, false, true);
    expect(store.get(id).progress[origin]).toBe(2);
    expect(store.advance(id, origin, 2).completed).toEqual([origin]);
  });
}
