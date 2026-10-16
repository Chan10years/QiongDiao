import { ExperienceStore } from "./experience-store";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "@/src/config/env";
import { createDatabase } from "@/src/infrastructure/db/client";
import { DrizzleVirtualRepository } from "./repository";
import { QwenVirtualProvider, type AiDiagnosticContext } from "./provider";
import { VirtualSessionService } from "@/src/application/virtual/session-service";
import type { VirtualAiConfig } from "@/src/domain/virtual/ai-config";

let runtime: ReturnType<typeof createRuntime> | undefined;
function createRuntime() {
  const env = parseEnv();
  mkdirSync(path.dirname(path.resolve(env.DATABASE_PATH)), { recursive: true });
  mkdirSync(env.UPLOAD_DIR, { recursive: true });
  const handle = createDatabase(env.DATABASE_PATH);
  handle.applyMigrations();
  const repository = new DrizzleVirtualRepository(handle.db);
  const provider = new QwenVirtualProvider(env);
  const providerFor = (config?: VirtualAiConfig, diagnostics?: AiDiagnosticContext) =>
    config
      ? new QwenVirtualProvider(
          {
            ...env,
            AI_MODE: "qwen",
            DASHSCOPE_API_KEY: config.apiKey,
            QWEN_BASE_URL: config.baseUrl,
            QWEN_VISION_MODEL: config.visionModel,
            QWEN_RECIPE_MODEL: config.recipeModel,
          },
          diagnostics,
        )
      : diagnostics
        ? new QwenVirtualProvider(env, diagnostics)
        : provider;
  return {
    env,
    experiences: new ExperienceStore(handle.db),
    repository,
    provider,
    providerFor,
    service: new VirtualSessionService(repository, provider),
  };
}
export function virtualRuntime() {
  return (runtime ??= createRuntime());
}
