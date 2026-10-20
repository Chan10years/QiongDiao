import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { readFileSync, mkdirSync, existsSync, readdirSync, lstatSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const { output } = JSON.parse(readFileSync("dist/latest-desktop.json", "utf8"));
const data = path.resolve("tmp", `desktop-check-${Date.now()}`);
mkdirSync(data, { recursive: true });
function audit(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    assert(!lstatSync(file).isSymbolicLink(), `External link: ${file}`);
    assert(!entry.name.startsWith(".env"), `Developer environment file: ${file}`);
    if (entry.isDirectory()) audit(file);
  }
}
audit(output);
const smoke = spawnSync(path.join(output, "琼调.exe"), ["--smoke-test"], {
  env: { ...process.env, QIONGDIAO_DATA_DIR: data },
  timeout: 100000,
});
assert.equal(
  smoke.status,
  0,
  existsSync(path.join(data, "desktop.log"))
    ? readFileSync(path.join(data, "desktop.log"), "utf8")
    : String(smoke.error),
);
const base = "http://127.0.0.1:43821";
assert.equal(
  await fetch(`${base}/api/health`).then(
    () => true,
    () => false,
  ),
  false,
  "Launcher must stop its service on exit",
);
let server;
let browser;
async function start() {
  server = spawn(path.join(output, "runtime/node.exe"), ["desktop.cjs"], {
    cwd: path.join(output, "app"),
    env: { ...process.env, QIONGDIAO_DATA_DIR: data },
    stdio: "inherit",
    windowsHide: true,
  });
  for (let i = 0; i < 120; i++) {
    if (
      await fetch(`${base}/api/health`).then(
        (r) => r.ok,
        () => false,
      )
    )
      return;
    if (server.exitCode !== null) throw new Error("Packaged server exited early");
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("Packaged server readiness timeout");
}
async function stop() {
  if (server && server.exitCode === null) {
    const stopped = new Promise((resolve) => server.once("exit", resolve));
    server.kill();
    await stopped;
  }
}
try {
  await start();
  const health = await (await fetch(`${base}/api/health`)).json();
  assert.equal(health.checks.database, "ok");
  assert.equal(health.checks.uploads, "ok");
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    // Fallback mode deliberately returns 503 for recognition; the visible notice is checked below.
    if (response.url().endsWith("/recognition") && response.status() === 503) return;
    if (response.url().startsWith(base) && response.status() >= 500)
      errors.push(`${response.status()} ${response.url()}`);
  });
  // Allow only the bundled local server, proving no CDN is needed for these flows.
  await page.route("**/*", (route) =>
    route.request().url().startsWith(base) ? route.continue() : route.abort(),
  );
  await page.goto(base, { waitUntil: "networkidle" });
  assert.match(await page.title(), /从农园到杯中/);
  await page.screenshot({ path: path.join(data, "homepage.png"), fullPage: true });
  await page.goto(`${base}/mix`);
  await page.getByRole("heading", { name: "选择调饮材料" }).waitFor();
  await page.getByRole("button", { name: "拍照加入手边饮料" }).click();
  const buffer = await sharp({ create: { width: 20, height: 20, channels: 3, background: "#fff" } })
    .png()
    .toBuffer();
  await page
    .getByLabel("选择饮品照片")
    .setInputFiles({ name: "desktop.png", mimeType: "image/png", buffer });
  await page.locator(".island-toast").filter({ hasText: "当前未启用图片识别" }).waitFor();
  const sessionId = new URL(page.url()).pathname.split("/").at(-1);
  const saved = await (await fetch(`${base}/api/virtual/sessions/${sessionId}`)).json();
  assert.match(saved.data.imageId, /^[0-9a-f-]{36}$/);
  await page.goto(`${base}/legacy`);
  await page.getByRole("button", { name: "开始我的风味实验" }).waitFor();
  assert.deepEqual(errors, []);
  await browser.close();
  browser = null;
  await stop();
  await start();
  const restored = await (await fetch(`${base}/api/virtual/sessions/${sessionId}`)).json();
  assert.equal(restored.data.imageId, saved.data.imageId);
  console.log(
    `DESKTOP_VERIFY_PASS: exe launch/exit, health, offline assets, upload, persisted session, legacy. Evidence: ${data}`,
  );
} finally {
  if (browser) await browser.close();
  await stop();
}
