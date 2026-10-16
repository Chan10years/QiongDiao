import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createVirtualFixture } from "@/tests/helpers/virtual-runtime";
import { GET } from "@/app/api/health/route";
let fixture: ReturnType<typeof createVirtualFixture>;
beforeEach(() => {
  fixture = createVirtualFixture();
  for (const [name, value] of Object.entries(fixture.env)) vi.stubEnv(name, String(value));
});
afterEach(() => {
  vi.unstubAllEnvs();
  fixture.close();
});
it("reports ready for migrated Hainan data and a writable upload directory without exposing configuration", async () => {
  const before = readdirSync(fixture.directory);
  const response = await GET();
  expect(response.status).toBe(200);
  const result = await response.json();
  expect(result).toMatchObject({
    status: "ok",
    checks: { database: "ok", uploads: "ok", recipeProvider: "fallback" },
  });
  expect(JSON.stringify(result)).not.toContain(fixture.directory);
  expect(readdirSync(fixture.directory)).toEqual(before);
});
it.each(["missing", "corrupt", "missing-tables"])("returns 503 for a %s database", async (mode) => {
  const dbPath = path.join(fixture.directory, "unusable.db");
  if (mode === "corrupt") writeFileSync(dbPath, "not a database");
  if (mode === "missing-tables") fixture.db.sqlite.exec("DROP TABLE virtual_sessions");
  vi.stubEnv("DATABASE_PATH", mode === "missing-tables" ? fixture.env.DATABASE_PATH : dbPath);
  const response = await GET();
  expect(response.status).toBe(503);
  expect((await response.json()).checks.database).toBe("error");
  if (mode === "missing") expect(readdirSync(fixture.directory)).not.toContain("unusable.db");
});
it("returns 503 when the upload path is a file", async () => {
  const uploads = path.join(fixture.directory, "file-instead-of-directory");
  writeFileSync(uploads, "keep");
  vi.stubEnv("UPLOAD_DIR", uploads);
  const response = await GET();
  expect(response.status).toBe(503);
  expect((await response.json()).checks.uploads).toBe("error");
});
it("makes a fresh deployment healthy after the seed startup command", async () => {
  vi.stubEnv("UPLOAD_DIR", path.join(fixture.directory, "fresh-uploads"));
  execFileSync(process.execPath, ["--import", "tsx", "scripts/db-seed.ts"], {
    env: process.env,
    stdio: "pipe",
  });
  expect((await GET()).status).toBe(200);
});
it("returns 503 when tables are readable but an actual session write is denied", async () => {
  fixture.db.sqlite.exec(
    "CREATE TRIGGER deny_session_writes BEFORE INSERT ON virtual_sessions BEGIN SELECT RAISE(ABORT, 'fixture write denied'); END",
  );
  const before = fixture.db.sqlite.prepare("SELECT * FROM virtual_sessions").all();
  const response = await GET();
  expect(response.status).toBe(503);
  expect((await response.json()).checks.database).toBe("error");
  expect(fixture.db.sqlite.prepare("SELECT * FROM virtual_sessions").all()).toEqual(before);
});
it("does not report healthy while another connection prevents database writes", async () => {
  fixture.db.sqlite.exec("BEGIN IMMEDIATE");
  try {
    const response = await GET();
    expect(response.status).toBe(503);
    expect((await response.json()).checks.database).toBe("error");
  } finally {
    fixture.db.sqlite.exec("ROLLBACK");
  }
  expect((await GET()).status).toBe(200);
});
it("rolls back successful probes without changing any existing session or creating check data", async () => {
  const sessions = fixture.db.sqlite.prepare("SELECT * FROM virtual_sessions").all();
  const experiences = fixture.db.sqlite.prepare("SELECT * FROM experience_sessions").all();
  for (let attempt = 0; attempt < 3; attempt++) expect((await GET()).status).toBe(200);
  expect(fixture.db.sqlite.prepare("SELECT * FROM virtual_sessions").all()).toEqual(sessions);
  expect(fixture.db.sqlite.prepare("SELECT * FROM experience_sessions").all()).toEqual(experiences);
});
