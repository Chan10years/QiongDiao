import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createDatabase } from "@/src/infrastructure/db/client";
import { ExperienceStore } from "@/src/infrastructure/virtual/experience-store";
import { DrizzleVirtualRepository } from "@/src/infrastructure/virtual/repository";
import { VirtualSessionService } from "@/src/application/virtual/session-service";
import type { AppEnvironment } from "@/src/config/env";
import type { VirtualProvider } from "@/src/providers/virtual-provider";

export function createVirtualFixture() {
  const directory = mkdtempSync(path.join(tmpdir(), "hainan-test-"));
  const env: AppEnvironment = {
    NODE_ENV: "test",
    APP_BASE_URL: "http://localhost:3187",
    HOSTNAME: "127.0.0.1",
    PORT: 3187,
    DATABASE_PATH: path.join(directory, "app.db"),
    UPLOAD_DIR: directory,
    MAX_UPLOAD_BYTES: 12582912,
    MAX_IMAGE_PIXELS: 40000000,
    IMAGE_LONG_EDGE: 2048,
    AI_MODE: "fallback",
    ENABLE_WEB_SEARCH: false,
    SEARCH_TIMEOUT_MS: 2500,
    LOG_LEVEL: "error",
    DATA_RETENTION_DAYS: 7,
  };
  const db = createDatabase(env.DATABASE_PATH);
  db.applyMigrations();
  const experiences = new ExperienceStore(db.db);
  const repository = new DrizzleVirtualRepository(db.db);
  const experience = experiences.create();
  const session = repository.create(randomUUID(), undefined, experience.id);
  const provider: VirtualProvider = {
    recognize: async () => [],
    estimateAttributes: async () => ({ items: [] }),
    propose: async () => ({ portions: [], reason: "fixture", unusedReasons: {}, unmetGoals: [] }),
  };
  const runtime = {
    env,
    experiences,
    repository,
    providerFor: () => provider,
    service: new VirtualSessionService(repository, provider),
  };
  return {
    directory,
    env,
    db,
    repository,
    session,
    runtime,
    close() {
      db.close();
      if (!path.resolve(directory).startsWith(path.resolve(tmpdir()) + path.sep))
        throw new Error("Fixture cleanup must stay in temp directory");
      rmSync(directory, { recursive: true, force: true });
    },
  };
}

export const jsonRequest = (body: unknown) =>
  new Request("http://localhost/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
