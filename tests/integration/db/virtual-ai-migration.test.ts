import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  copyFileSync,
  writeFileSync,
  rmSync,
} from "node:fs";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { createDatabase, type DatabaseHandle } from "@/src/infrastructure/db/client";
import { ExperienceStore } from "@/src/infrastructure/virtual/experience-store";
import { DrizzleVirtualRepository } from "@/src/infrastructure/virtual/repository";
import { VirtualSessionService } from "@/src/application/virtual/session-service";

async function withOldDatabase(run: (db: DatabaseHandle) => void | Promise<void>) {
  const directory = mkdtempSync(path.join(tmpdir(), "hainan-ai-migration-"));
  const oldMigrations = path.join(directory, "migrations");
  mkdirSync(path.join(oldMigrations, "meta"), { recursive: true });
  const journal = JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8"));
  journal.entries = journal.entries.filter((entry: { idx: number }) => entry.idx < 9);
  writeFileSync(path.join(oldMigrations, "meta/_journal.json"), JSON.stringify(journal));
  for (const file of readdirSync("drizzle").filter((name) => /^000[0-8]_.*\.sql$/.test(name)))
    copyFileSync(path.join("drizzle", file), path.join(oldMigrations, file));
  const db = createDatabase(path.join(directory, "app.db"));
  try {
    db.applyMigrations(oldMigrations);
    await run(db);
  } finally {
    db.close();
    if (!path.resolve(directory).startsWith(path.resolve(tmpdir()) + path.sep))
      throw new Error("Unsafe cleanup");
    rmSync(directory, { recursive: true, force: true });
  }
}

it("upgrades an existing Hainan database without changing sessions or pictures", async () => {
  await withOldDatabase((db) => {
    db.sqlite
      .prepare("INSERT INTO virtual_sessions VALUES(?,?,?)")
      .run("saved-session", 7, "saved snapshot bytes");
    db.sqlite
      .prepare("INSERT INTO virtual_images VALUES(?,?,?)")
      .run("saved-image", "saved-session", "keep.jpg");
    db.applyMigrations();
    expect(db.sqlite.prepare("SELECT * FROM virtual_sessions").all()).toEqual([
      { id: "saved-session", version: 7, snapshot_json: "saved snapshot bytes" },
    ]);
    expect(db.sqlite.prepare("SELECT * FROM virtual_images").all()).toEqual([
      { id: "saved-image", session_id: "saved-session", object_key: "keep.jpg" },
    ]);
    expect(db.sqlite.prepare("SELECT * FROM virtual_ai_leases").all()).toEqual([]);
  });
});

it("adds AI leases without rewriting six-scene unlocks, actual saved recipe results or image keys", async () => {
  await withOldDatabase(async (db) => {
    const store = new ExperienceStore(db.db);
    const experience = store.create();
    for (let step = 0; step < 6; step++) store.advance(experience.id, "pandan", step);
    const repository = new DrizzleVirtualRepository(db.db);
    const service = new VirtualSessionService(repository, {
      recognize: async () => [],
      estimateAttributes: async () => ({ items: [] }),
      propose: async () => {
        throw new Error("AI must not be called for the earned recipe");
      },
    });
    let session = repository.create(randomUUID(), "pandan", experience.id);
    session = await service.execute(session.id, "load-recipe", {
      requestId: randomUUID(),
      expectedVersion: session.version,
      recipeId: "pandan-coconut",
    });
    session = await service.execute(session.id, "simulations", {
      requestId: randomUUID(),
      expectedVersion: session.version,
      draftVersion: session.draft.version,
    });
    db.sqlite
      .prepare("INSERT INTO virtual_images VALUES(?,?,?)")
      .run(randomUUID(), session.id, "preserve-pandan.jpg");
    const tables = [
      "virtual_sessions",
      "virtual_results",
      "virtual_images",
      "experience_sessions",
    ] as const;
    const before = tables.map((table) => db.sqlite.prepare(`SELECT * FROM ${table}`).all());
    db.applyMigrations();
    expect(tables.map((table) => db.sqlite.prepare(`SELECT * FROM ${table}`).all())).toEqual(
      before,
    );
    expect(db.sqlite.prepare("SELECT * FROM virtual_ai_leases").all()).toEqual([]);
    expect(new ExperienceStore(db.db).get(experience.id)).toMatchObject({
      progress: { pandan: 6 },
      completed: ["pandan"],
      liquidIds: ["hainan-pandan-liquid", "hainan-coconut-milk"],
      recipeIds: ["pandan-coconut"],
    });
    expect(new DrizzleVirtualRepository(db.db).get(session.id)?.result).toMatchObject({
      totalMl: 240,
      cup: { capacityMl: 300 },
      portions: [
        { materialId: "hainan-pandan-liquid", amountMl: 120 },
        { materialId: "hainan-coconut-milk", amountMl: 120 },
      ],
      referenceRecipe: {
        name: "斑兰椰奶",
        sourceUrl: "https://www.greedygirlgourmet.com/pandan-milk/",
      },
    });
  });
});
