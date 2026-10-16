import { mkdirSync, mkdtempSync } from "node:fs";
import path from "node:path";

import { defineConfig, devices } from "@playwright/test";

const outputRoot = path.resolve("output/playwright");
mkdirSync(outputRoot, { recursive: true });
const runtimeDirectory =
  process.env.E2E_RUNTIME_DIRECTORY ?? mkdtempSync(path.join(outputRoot, "runtime-"));
process.env.E2E_RUNTIME_DIRECTORY = runtimeDirectory;
const databasePath = path.join(runtimeDirectory, "app.db");
const uploadDirectory = path.join(runtimeDirectory, "uploads");
// Allow an isolated port when another local run already owns the default.
const port = Number(process.env.E2E_PORT ?? 3187);
const baseURL = `http://127.0.0.1:${port}`;
// Fresh production build and data; retained after exit for diagnostics on Windows.
const distDir = `.next-e2e-${port}-${process.pid}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}),
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 5"] },
    },
  ],
  webServer: {
    command: `"${process.execPath}" --import tsx scripts/e2e-server.ts`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 600000,
    env: {
      APP_BASE_URL: baseURL,
      E2E_RUNTIME_DIRECTORY: runtimeDirectory,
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
