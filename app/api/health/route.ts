import { parseEnv } from "@/src/config/env";
import {
  getHealthSnapshot,
  probeDatabase,
  probeUploads,
  type HealthSnapshot,
} from "@/src/infrastructure/health/get-health";

export const dynamic = "force-dynamic";

const version = process.env.BUILD_ID ?? "local";

async function getConfiguredHealth(): Promise<HealthSnapshot> {
  try {
    const environment = parseEnv();

    return getHealthSnapshot({
      database: probeDatabase(environment.DATABASE_PATH),
      uploads: await probeUploads(environment.UPLOAD_DIR),
      recipeProvider: environment.AI_MODE,
      visionProvider: environment.AI_MODE,
      searchProvider: environment.ENABLE_WEB_SEARCH ? "web" : "disabled",
      version,
    });
  } catch {
    return getHealthSnapshot({
      database: "error",
      uploads: "error",
      recipeProvider: "unknown",
      visionProvider: "unknown",
      searchProvider: "unknown",
      version,
    });
  }
}

export async function GET(): Promise<Response> {
  const snapshot = await getConfiguredHealth();

  return Response.json(snapshot, {
    status: snapshot.status === "ok" ? 200 : 503,
  });
}
