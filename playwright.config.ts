import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { defineConfig, devices } from "@playwright/test";

const runtimeDirectory = mkdtempSync(path.join(tmpdir(), "qiandiao-e2e-"));
const databasePath = path.join(runtimeDirectory, "app.db");
const uploadDirectory = path.join(runtimeDirectory, "uploads");
// Allow an isolated port when another local run already owns the default.
const port = Number(process.env.E2E_PORT ?? 3187);
const baseURL = `http://127.0.0.1:${port}`;
// Each run needs a fresh Next dev cache; a reused cache can serve stale route manifests.
const distDir = `.next-e2e-${port}-${process.pid}`;

function cleanupRuntimeDirectory(): void {
  // Windows can briefly retain SQLite handles after the dev server stops.
  rmSync(runtimeDirectory, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}

process.once("exit", cleanupRuntimeDirectory);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "html",
  use: {
    baseURL,
    ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}),
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 5"] },
    },
  ],
  webServer: {
    // Migration, seed and a fresh Next cache can exceed one minute on Windows.
    timeout: 120000,
    command: `node --import tsx scripts/db-migrate.ts && node --import tsx scripts/db-seed.ts && node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    reuseExistingServer: process.env.PLAYWRIGHT_REUSE_SERVER === "true",
    env: {
      APP_BASE_URL: baseURL,
      NEXT_DIST_DIR: distDir,
      HOSTNAME: "127.0.0.1",
      PORT: String(port),
      DATABASE_PATH: databasePath,
      UPLOAD_DIR: uploadDirectory,
      MAX_UPLOAD_BYTES: "12582912",
      MAX_IMAGE_PIXELS: "40000000",
      IMAGE_LONG_EDGE: "2048",
      AI_MODE: "fallback",
      ENABLE_WEB_SEARCH: "false",
      SEARCH_TIMEOUT_MS: "2500",
      LOG_LEVEL: "error",
      DATA_RETENTION_DAYS: "7",
    },
  },
});
