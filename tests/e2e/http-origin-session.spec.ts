import { test, expect } from "@playwright/test";
import sharp from "sharp";

test("HTTP IP origin creates a session, executes commands and uploads without native randomUUID", async ({
  page,
  baseURL,
}) => {
  // Serve the real production pages through an offline HTTP IP origin; no external connection.
  const origin = "http://192.0.2.1";
  await page.route(`${origin}/**`, async (route) => {
    const url = new URL(route.request().url());
    const response = await route.fetch({ url: `${baseURL}${url.pathname}${url.search}` });
    await route.fulfill({ response });
  });
  await page.goto(`${origin}/mix`);
  expect(
    await page.evaluate(() => ({ secure: isSecureContext, uuid: typeof crypto.randomUUID })),
  ).toEqual({ secure: false, uuid: "undefined" });
  await expect(page.getByRole("heading", { name: "选择调饮材料" })).toBeVisible();
  await page.getByRole("button", { name: "拍照加入手边饮料" }).click();
  await expect(page.getByRole("heading", { name: "拍下你的饮品" })).toBeVisible();
  const buffer = await sharp({ create: { width: 20, height: 20, channels: 3, background: "#fff" } })
    .png()
    .toBuffer();
  await page
    .getByLabel("选择饮品照片")
    .setInputFiles({ name: "http.png", mimeType: "image/png", buffer });
  await expect(page.locator(".island-toast")).toContainText("当前未启用图片识别");
  const sessionId = new URL(page.url()).pathname.split("/").at(-1);
  const session = await page.evaluate(
    async (id) => (await (await fetch(`/api/virtual/sessions/${id}`)).json()).data,
    sessionId,
  );
  expect(session.imageId).toMatch(/^[0-9a-f-]{36}$/);
});

test("production Hainan map and legacy entry both load", async ({ page }) => {
  const health = await page.request.get("/api/health");
  expect(health.status()).toBe(200);
  expect((await health.json()).checks).toMatchObject({ database: "ok", uploads: "ok" });
  await page.goto("/");
  await expect(page).toHaveTitle(/从农园到杯中/);
  await page.goto("/legacy");
  await expect(page.getByRole("button", { name: "开始我的风味实验" })).toBeVisible();
});
