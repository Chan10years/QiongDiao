import Database from "better-sqlite3";
import { randomUUID } from "node:crypto";
import { open, unlink } from "node:fs/promises";
import path from "node:path";

export type LocalHealthStatus = "ok" | "error";

export function probeDatabase(databasePath: string): LocalHealthStatus {
  let database: Database.Database | undefined;
  try {
    database = new Database(databasePath, { fileMustExist: true, timeout: 1000 });
    database.prepare("SELECT id FROM virtual_sessions LIMIT 1").get();
    database.prepare("SELECT id FROM experience_sessions LIMIT 1").get();
    database.exec("BEGIN IMMEDIATE");
    database
      .prepare("INSERT INTO virtual_sessions(id, version, snapshot_json) VALUES (?, 0, '{}')")
      .run(`health:${randomUUID()}`);
    database.exec("ROLLBACK");
    return "ok";
  } catch {
    return "error";
  } finally {
    if (database?.inTransaction) {
      try {
        database.exec("ROLLBACK");
      } catch {
        /* Closing also rolls back an uncommitted probe. */
      }
    }
    database?.close();
  }
}

export async function probeUploads(uploadDir: string): Promise<LocalHealthStatus> {
  const probePath = path.join(uploadDir, `.health-${randomUUID()}`);
  let created = false;
  try {
    const file = await open(probePath, "wx");
    created = true;
    try {
      await file.writeFile("health");
    } finally {
      await file.close();
    }
    await unlink(probePath);
    created = false;
    return "ok";
  } catch {
    return "error";
  } finally {
    if (created) await unlink(probePath).catch(() => {});
  }
}

export interface HealthDependencies {
  database: LocalHealthStatus;
  uploads: LocalHealthStatus;
  recipeProvider: string;
  visionProvider: string;
  searchProvider: string;
  version: string;
}

export interface HealthSnapshot {
  status: "ok" | "degraded";
  checks: {
    database: LocalHealthStatus;
    uploads: LocalHealthStatus;
    recipeProvider: string;
    visionProvider: string;
    searchProvider: string;
  };
  version: string;
}

export function getHealthSnapshot(dependencies: HealthDependencies): HealthSnapshot {
  const { database, uploads, recipeProvider, visionProvider, searchProvider, version } =
    dependencies;

  return {
    status: database === "ok" && uploads === "ok" ? "ok" : "degraded",
    checks: {
      database,
      uploads,
      recipeProvider,
      visionProvider,
      searchProvider,
    },
    version,
  };
}
