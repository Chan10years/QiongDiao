import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  copyFileSync,
  writeFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { createDatabase } from "@/src/infrastructure/db/client";

it("upgrades an existing Hainan database without changing sessions or pictures", () => {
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
  } finally {
    db.close();
    if (!path.resolve(directory).startsWith(path.resolve(tmpdir()) + path.sep))
      throw new Error("Unsafe cleanup");
    rmSync(directory, { recursive: true, force: true });
  }
});
