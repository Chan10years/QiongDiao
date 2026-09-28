import { test, expect, type Page } from "@playwright/test";
import path from "node:path";
import { mkdir } from "node:fs/promises";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import type { VirtualSession } from "@/src/domain/virtual/model";

async function setAmount(page: Page, name: string, amount: number) {
  const slider = page.getByRole("slider", { name: `${name}用量滑杆` });
  await expect(slider).toBeEnabled();
  await slider.evaluate((element, value) => {
    const input = element as HTMLInputElement;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(
      input,
      String(value),
    );
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, amount);
  await expect(slider).toHaveValue(String(amount));
}

async function expectUnclippedInjector(page: Page) {
  const geometry = await page.evaluate(() => {
    const crown = document.querySelector(".injector-crown")!.getBoundingClientRect();
    const header = document.querySelector(".island-header")!.getBoundingClientRect();
    const stage = document.querySelector(".scene-stage")!.getBoundingClientRect();
    return {
      top: crown.top,
      left: crown.left,
      right: crown.right,
      safeTop: Math.max(header.bottom, stage.top),
      width: innerWidth,
    };
  });
  expect(geometry.top).toBeGreaterThan(geometry.safeTop + 2);
  expect(geometry.left).toBeGreaterThan(0);
  expect(geometry.right).toBeLessThan(geometry.width);
}

async function expectViewportRetraction(page: Page) {
  const frames = await page.evaluate(
    () =>
      new Promise<{ top: number; bottom: number; stageTop: number; clip: string }[]>((resolve) => {
        const samples: { top: number; bottom: number; stageTop: number; clip: string }[] = [];
        const material = document
          .querySelector(".drink-injector")
          ?.getAttribute("data-material-id");
        const start = performance.now();
        const sample = () => {
          const injector = document.querySelector(".drink-injector");
          if (
            !injector ||
            injector.getAttribute("data-material-id") !== material ||
            performance.now() - start > 4000
          ) {
            resolve(samples);
            return;
          }
          if (
            injector.closest("[data-pour-phase]")?.getAttribute("data-pour-phase") === "ascending"
          ) {
            const box = injector.getBoundingClientRect();
            const stage = document.querySelector(".scene-stage")!;
            samples.push({
              top: box.top,
              bottom: box.bottom,
              stageTop: stage.getBoundingClientRect().top,
              clip: getComputedStyle(stage).clipPath,
            });
          }
          requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
      }),
  );
  expect(frames.length).toBeGreaterThan(3);
  expect(frames.every((frame) => frame.clip === "none")).toBe(true);
  expect(frames.some((frame) => frame.top < frame.stageTop && frame.bottom > 0)).toBe(true);
  expect(frames.at(-1)!.bottom).toBeLessThan(-10);
}

async function screenshot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
        .map((animation) => animation.finished.catch(() => {})),
    ),
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1)).toBe(
    true,
  );
  if (!process.env.VIRTUAL_QA_DIR) return;
  await mkdir(process.env.VIRTUAL_QA_DIR, { recursive: true });
  await page.screenshot({
    path: path.join(process.env.VIRTUAL_QA_DIR, `${name}.png`),
    fullPage: true,
    scale: "css",
  });
}
async function addDrink(page: Page, name: string) {
  await page.getByRole("button", { name: "补充饮品", exact: true }).last().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("饮品名称").fill(name);
  await screenshot(page, "drink-dialog-mobile");
  await dialog.getByRole("button", { name: "是", exact: true }).click();
  await dialog.getByRole("button", { name: "不含酒精", exact: true }).click();
  await dialog.getByRole("button", { name: "保存饮品", exact: true }).click();
  await expect(dialog).toBeHidden();
}
async function startWithDefaultModel(page: Page) {
  await page.getByRole("button", { name: "开始调饮", exact: true }).click();
  await page
    .getByRole("dialog", { name: "AI 模型配置" })
    .getByRole("button", { name: "沿用项目默认配置" })
    .click();
}
async function begin(page: Page) {
  await page.goto("/");
  await expect(page).toHaveTitle(/海南风味/);
  await startWithDefaultModel(page);
  await expect(page.getByRole("heading", { name: "拍下你的饮品" })).toBeVisible();
  await expect(page.getByRole("button", { name: "拍一张", exact: true })).toBeVisible();
  await screenshot(page, "capture-mobile");
  await page.getByRole("button", { name: "手动补充饮品" }).click();
  await expect(page.getByRole("heading", { name: "是这些饮品吗？" })).toBeVisible();
}
for (const restored of [false, true]) {
  test(`return home starts an empty mix (${restored ? "restored" : "uninterrupted"} session)`, async ({
    page,
    request,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await begin(page);
    await addDrink(page, "重新开始测试饮品");
    await page.getByRole("button", { name: "没问题，继续" }).click();
    const estimated = page.waitForResponse((response) =>
      response.url().endsWith("/estimate-attributes"),
    );
    await page.getByRole("button", { name: "仅使用我的饮品" }).click();
    await estimated;
    await setAmount(page, "重新开始测试饮品", 120);
    await expect(page.locator(".save-status")).toHaveText("已保存");
    await page.getByRole("button", { name: "按配比调饮" }).click();
    await expect(page.getByRole("heading", { name: "这一杯，会是什么味道？" })).toBeVisible({
      timeout: 12000,
    });
    const oldId = new URL(page.url()).pathname.split("/").at(-1)!;
    if (restored) await page.reload();
    await page.getByRole("button", { name: "返回初始页" }).click();
    await expect(page.getByRole("button", { name: "开始调饮", exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    await screenshot(page, `reset-home-${restored ? "restored" : "uninterrupted"}`);
    const created = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/virtual/sessions") && response.request().method() === "POST",
    );
    await startWithDefaultModel(page);
    const fresh: VirtualSession = (await (await created).json()).data;
    expect(fresh.id).not.toBe(oldId);
    expect(fresh.state).toBe("SCAN");
    expect(fresh.materials).toEqual([]);
    expect(fresh.draft.portions).toEqual([]);
    expect(fresh.result).toBeNull();
    await expect(page.getByRole("heading", { name: "拍下你的饮品" })).toBeVisible();
    const old = (await (await request.get(`/api/virtual/sessions/${oldId}`)).json()).data;
    expect(old.state).toBe("RESULT");
    expect(errors).toEqual([]);
  });
}

test("manual journey, capacity, recovery, unavailable AI and subjective feedback", async ({
  page,
}) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  const fontFailures: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.url().includes("/fonts/") && !response.ok()) fontFailures.push(response.url());
  });
  page.on("requestfailed", (request) => {
    if (request.url().includes("/fonts/")) fontFailures.push(request.url());
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await page.evaluate(async () => {
    await document.fonts.load('700 32px "Douyin Sans"', "海南风味");
    await document.fonts.load('400 16px "Noto Sans SC"', "虚拟效果预览");
  });
  expect(
    await page.evaluate(() => document.fonts.check('700 32px "Douyin Sans"', "海南风味")),
  ).toBe(true);
  await expect(page.locator("h1")).toHaveCSS("font-family", /Douyin Sans/);
  await screenshot(page, "home-mobile");
  await page.setViewportSize({ width: 1280, height: 900 });
  await screenshot(page, "home-desktop");
  await page.setViewportSize({ width: 360, height: 800 });
  await begin(page);
  await addDrink(page, "我带的饮品甲");
  await addDrink(page, "我带的饮品乙");
  await screenshot(page, "confirm-mobile");
  await page.getByRole("button", { name: "没问题，继续" }).click();
  await expect(page.getByText("暂无可用特色推荐")).toBeVisible();
  await screenshot(page, "selection-mobile");
  await page.getByRole("button", { name: "仅使用我的饮品" }).click();
  await expect(page.getByRole("heading", { name: "调一杯，试试看" })).toBeVisible();
  await expect(page.getByRole("button", { name: "按配比调饮" })).toBeDisabled();
  await setAmount(page, "我带的饮品甲", 200);
  await setAmount(page, "我带的饮品乙", 100);
  await expect(page.locator(".save-status")).toHaveText("已保存");
  await page.getByRole("button", { name: "矮杯 200 ml" }).click();
  await expect(page.getByText("超出杯容量 100 ml")).toBeVisible();
  await expect(page.getByRole("button", { name: "按配比调饮" })).toBeDisabled();
  await page.getByRole("button", { name: "等比例缩减到杯容量" }).click();
  await expect(page.getByLabel("我带的饮品甲用量滑杆", { exact: true })).toHaveValue("133");
  await expect(page.getByLabel("我带的饮品乙用量滑杆", { exact: true })).toHaveValue("67");
  await expect(page.locator(".save-status")).toHaveText("已保存");
  await page.reload();
  await expect(page.getByLabel("我带的饮品甲用量滑杆", { exact: true })).toHaveValue("133");
  if (await page.getByRole("button", { name: "关闭提示" }).isVisible())
    await page.getByRole("button", { name: "关闭提示" }).click();
  await page.getByRole("button", { name: "AI 一键调饮" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "AI 暂不可用" })).toBeVisible();
  await screenshot(page, "toast-mobile");
  await expect(page.getByLabel("我带的饮品甲用量滑杆", { exact: true })).toHaveValue("133");
  await page.getByRole("button", { name: "关闭提示" }).click();
  await screenshot(page, "workbench-mobile");
  await page.getByRole("button", { name: "收起操作面板" }).click();
  await expect(page.locator(".portion-row")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "上一饮品" })).toBeDisabled();
  await setAmount(page, "我带的饮品甲", 120);
  await page.getByRole("button", { name: "下一饮品" }).click();
  await expect(page.getByRole("button", { name: "下一饮品" })).toBeDisabled();
  await setAmount(page, "我带的饮品乙", 80);
  await expect(page.locator(".save-status")).toHaveText("已保存");
  await screenshot(page, "workbench-collapsed-mobile");
  await page.setViewportSize({ width: 320, height: 640 });
  await screenshot(page, "workbench-collapsed-compact");
  await expect(page.getByRole("button", { name: "上一饮品" })).toBeInViewport();
  await expect(page.getByLabel("我带的饮品乙用量滑杆", { exact: true })).toBeInViewport();
  await page.setViewportSize({ width: 360, height: 800 });
  await page.getByRole("button", { name: "展开操作面板" }).click();
  await expect(page.getByLabel("我带的饮品甲用量滑杆", { exact: true })).toHaveValue("120");
  await expect(page.getByLabel("我带的饮品乙用量滑杆", { exact: true })).toHaveValue("80");
  await page.getByRole("button", { name: "高杯 400 ml" }).click();
  await expect(page.locator(".cup-leaving")).toHaveCount(1);
  await expect(page.locator(".cup-arriving")).toHaveCount(1);
  expect(
    await page.locator(".cup-leaving").evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("cup-exit-left");
  expect(
    await page.locator(".cup-arriving").evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("stage-enter");
  await expect(page.locator(".cup-leaving")).toHaveCount(0);
  await page.getByRole("button", { name: "矮杯 200 ml" }).click();
  await expect(page.locator(".cup-leaving")).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 740 });
  await screenshot(page, "workbench-compact");
  await page.setViewportSize({ width: 360, height: 800 });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
  await page.getByRole("button", { name: "按配比调饮" }).click();
  await expect(page.locator(".drink-injector")).toBeVisible();
  await expect(page.getByRole("button", { name: "跳过动画" })).toHaveCount(0);
  await expect(page.locator('[data-pour-phase="pouring"]')).toBeVisible();
  await screenshot(page, "injecting-mobile");
  await expectUnclippedInjector(page);
  await expect(page.getByRole("heading", { name: "这一杯，会是什么味道？" })).toBeVisible({
    timeout: 12000,
  });
  await expect(page.getByRole("button", { name: "实际尝过，调一版" })).toBeEnabled({
    timeout: 7000,
  });
  await expect(page.getByText("现有资料不足，暂不能预估风味。")).toBeVisible();
  let replayWrites = 0;
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith("/simulations")) replayWrites++;
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "重播调饮" }).click();
  await expect(page.getByRole("button", { name: "返回", exact: true })).toBeDisabled();
  await expect(page.locator(".drink-injector")).toBeVisible();
  await expect(page.getByRole("button", { name: "实际尝过，调一版" })).toBeEnabled({
    timeout: 10000,
  });
  await expect(page.locator(".pour-stream")).toHaveCount(0);
  expect(replayWrites).toBe(0);
  await screenshot(page, "result-mobile");
  await page.reload();
  await expect(page.getByText("虚拟预估 · V1")).toBeVisible();
  await page.getByRole("button", { name: "实际尝过，调一版" }).click();
  await expect(page.getByText("已试饮 · V1")).toBeVisible();
  await expect(page.getByRole("spinbutton")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "让 AI 调一版" })).toBeDisabled();
  await page.getByRole("button", { name: "少甜一点" }).click();
  expect(
    await page.getByRole("button", { name: "少甜一点" }).evaluate((button) => button.clientWidth),
  ).toBeGreaterThan(70);
  await screenshot(page, "taste-mobile");
  await page.getByRole("button", { name: "让 AI 调一版" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "AI 暂不可用" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "少甜一点" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "现在就挺好" }).click();
  await expect(page.getByText("虚拟预估 · V1")).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 900 });
  await screenshot(page, "result-desktop");
  const finishedSessionUrl = page.url();
  await page.getByRole("button", { name: "返回初始页" }).click();
  await expect(page.getByRole("button", { name: "开始调饮" })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await page.goto(finishedSessionUrl);
  await page.getByRole("button", { name: "返回调整" }).click();
  await expect(page.getByRole("heading", { name: "调一杯，试试看" })).toBeVisible();
  await expect(page.locator(".save-status")).toHaveText("已保存");
  await screenshot(page, "workbench-desktop");
  await page.getByRole("button", { name: "收起操作面板" }).click();
  await screenshot(page, "workbench-collapsed-desktop");
  expect(errors).toEqual([]);
  expect(fontFailures).toEqual([]);
});

test("individual confirmation and AI allocation use the same unskippable injector", async ({
  page,
  request,
}) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 390, height: 844 });
  await begin(page);
  await addDrink(page, "测试原料甲");
  await addDrink(page, "测试原料乙");
  await page.getByRole("button", { name: "没问题，继续" }).click();
  await page.getByRole("button", { name: "仅使用我的饮品" }).click();
  await expect(page.getByRole("heading", { name: "调一杯，试试看" })).toBeVisible();
  if (await page.getByRole("button", { name: "关闭提示" }).isVisible())
    await page.getByRole("button", { name: "关闭提示" }).click();
  await setAmount(page, "测试原料甲", 120);
  await setAmount(page, "测试原料乙", 80);
  await page.getByRole("button", { name: "高杯 400 ml" }).click();
  await expect(page.locator(".cup-leaving")).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 640 });
  await page.getByRole("button", { name: "确认注入测试原料甲" }).click();
  await expect(page.locator('[data-pour-phase="pouring"]')).toBeVisible();
  await expect(page.getByRole("button", { name: "返回", exact: true })).toBeDisabled();
  expect(Number(await page.locator(".mix-glass").getAttribute("data-visible-ml"))).toBeLessThan(
    120,
  );
  await screenshot(page, "individual-injection-mobile");
  await expectUnclippedInjector(page);
  await expectViewportRetraction(page);
  await expect(page.locator(".drink-injector")).toHaveCount(0, { timeout: 6000 });
  await expect(page.locator(".mix-glass")).toHaveAttribute("data-visible-ml", "120");
  await expect(page.getByRole("heading", { name: "调一杯，试试看" })).toBeVisible();
  await expect(page.getByRole("slider", { name: "测试原料乙用量滑杆" })).toBeEnabled();
  await screenshot(page, "one-ingredient-complete");
  const gap = await page.evaluate(() => {
    const svg = document.querySelector(".mix-glass")!.getBoundingClientRect();
    const panel = document.querySelector(".scene-panel")!.getBoundingClientRect();
    return panel.top - svg.bottom;
  });
  expect(gap).toBeGreaterThanOrEqual(20);
  await page.getByRole("button", { name: "确认注入测试原料乙" }).click();
  await expect(page.getByRole("heading", { name: "这一杯，会是什么味道？" })).toBeVisible({
    timeout: 8000,
  });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole("button", { name: "重播调饮" }).click();
  await expect(page.locator('[data-pour-phase="pouring"]')).toBeVisible();
  await screenshot(page, "injecting-desktop");
  await expectUnclippedInjector(page);
  await expectViewportRetraction(page);
  await expect(page.getByRole("button", { name: "返回调整" })).toBeEnabled({ timeout: 10000 });
  await page.setViewportSize({ width: 540, height: 1400 });
  await page.getByRole("button", { name: "重播调饮" }).click();
  await expect(page.locator('[data-pour-phase="pouring"]')).toBeVisible();
  await expectViewportRetraction(page);
  await expect(page.getByRole("button", { name: "返回调整" })).toBeEnabled({ timeout: 10000 });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole("button", { name: "返回调整" }).click();
  if (await page.getByRole("button", { name: "关闭提示" }).isVisible())
    await page.getByRole("button", { name: "关闭提示" }).click();
  const sessionId = new URL(page.url()).pathname.split("/").at(-1)!;
  const endpoint = `/api/virtual/sessions/${sessionId}`;
  let target: VirtualSession["draft"]["portions"] = [];
  let simulationCalls = 0;
  // Stub only the AI boundary; persist and estimate the proposed amounts through real local APIs.
  await page.route("**/mix-proposals", async (route) => {
    const session: VirtualSession = (await (await request.get(endpoint)).json()).data;
    target = session.draft.portions.map((p, index) => ({
      ...p,
      amountMl: index === 0 ? 100 : 150,
    }));
    await route.fulfill({
      json: { data: { ...session, proposal: { id: "test-ai", portions: target } } },
    });
  });
  await page.route("**/simulations", async (route) => {
    simulationCalls++;
    let session: VirtualSession = (await (await request.get(endpoint)).json()).data;
    const saved = await request.post(`${endpoint}/mix-draft`, {
      data: {
        requestId: randomUUID(),
        expectedVersion: session.version,
        cupId: session.draft.cupId,
        portions: target,
        preferences: null,
      },
    });
    expect(saved.ok()).toBe(true);
    session = (await saved.json()).data;
    const result = await request.post(`${endpoint}/simulations`, {
      data: {
        requestId: randomUUID(),
        expectedVersion: session.version,
        draftVersion: session.draft.version,
      },
    });
    expect(result.ok()).toBe(true);
    await route.fulfill({ json: await result.json() });
  });
  await page.getByRole("button", { name: "AI 一键调饮" }).click();
  await expect(page.locator('[data-pour-phase="pouring"]')).toBeVisible();
  expect(simulationCalls).toBe(0);
  await expect(page.locator(".drink-injector")).toHaveAttribute(
    "data-material-id",
    target[0].materialId,
  );
  await expect(page.locator(".drink-injector")).toHaveAttribute(
    "data-material-id",
    target[1].materialId,
    { timeout: 6000 },
  );
  expect(simulationCalls).toBe(0);
  await expect(page.getByRole("heading", { name: "这一杯，会是什么味道？" })).toBeVisible({
    timeout: 8000,
  });
  await expect(page.locator(".mix-glass")).toHaveAttribute("data-visible-ml", "250");
  expect(simulationCalls).toBe(1);
});

test("completed photo recognition brings in the glass and bottom panel without a document navigation", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let documents = 0;
  page.on("request", (r) => {
    if (r.isNavigationRequest() && r.frame() === page.mainFrame()) documents++;
  });
  // Stub the external vision boundary; upload and session state still use the isolated test server.
  await page.route("**/api/virtual/sessions/*/recognition", async (route) => {
    const input = route.request().postDataJSON();
    const response = await request.post(
      route
        .request()
        .url()
        .replace(/recognition$/, "manual"),
      {
        data: { requestId: randomUUID(), expectedVersion: input.expectedVersion },
      },
    );
    expect(response.ok()).toBe(true);
    await route.fulfill({ response });
  });
  await page.goto("/");
  await startWithDefaultModel(page);
  const buffer = await sharp({
    create: { width: 40, height: 40, channels: 3, background: "#4397ab" },
  })
    .png()
    .toBuffer();
  await page
    .getByLabel("选择饮品照片")
    .setInputFiles({ name: "test.png", mimeType: "image/png", buffer });
  await expect(page.getByRole("heading", { name: "是这些饮品吗？" })).toBeVisible();
  expect(documents).toBe(1);
  await expect(page.locator(".scene-stage")).toHaveCSS("animation-name", "stage-enter");
  await expect(page.locator(".scene-panel")).toHaveCSS("animation-name", "sheet-enter");
  await screenshot(page, "photo-confirm-mobile");
  await page.getByRole("button", { name: "收起操作面板" }).click();
  await expect(page.getByRole("button", { name: "展开操作面板" })).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  await page.getByRole("button", { name: "展开操作面板" }).click();
  await expect(page.getByRole("button", { name: "补充饮品", exact: true }).last()).toBeInViewport();
});

test("upload remains a real image and recognition failure permits manual confirmation", async ({
  page,
}) => {
  await page.goto("/");
  await startWithDefaultModel(page);
  const buffer = await sharp({
    create: { width: 40, height: 40, channels: 3, background: "#4397ab" },
  })
    .png()
    .toBuffer();
  await page
    .getByLabel("选择饮品照片")
    .setInputFiles({ name: "test.png", mimeType: "image/png", buffer });
  await expect(page.getByRole("alert").filter({ hasText: "当前未启用图片识别" })).toBeVisible();
  await expect(page.getByAltText("你上传的饮品照片")).toBeVisible();
  await page.getByRole("button", { name: "关闭提示" }).click();
  await page.getByRole("button", { name: "手动补充饮品" }).click();
  await addDrink(page, "人工补充");
  await page.getByRole("button", { name: "没问题，继续" }).click();
  await expect(page.getByText("暂无可用特色推荐")).toBeVisible();
});

test("replacing a photo clears old recognition and accepts the same file again", async ({
  page,
}) => {
  await page.goto("/");
  await startWithDefaultModel(page);
  const buffer = await sharp({
    create: { width: 40, height: 40, channels: 3, background: "#4397ab" },
  })
    .png()
    .toBuffer();
  const photo = { name: "test.png", mimeType: "image/png", buffer };
  await page.getByLabel("选择饮品照片").setInputFiles(photo);
  await expect(page.getByAltText("你上传的饮品照片")).toBeVisible();
  await page.getByRole("button", { name: "手动补充饮品" }).click();
  await addDrink(page, "旧饮品");
  await page.getByRole("button", { name: "更换照片" }).click();
  await expect(page.getByRole("heading", { name: "拍下你的饮品" })).toBeVisible();
  const firstImage = await page.getByAltText("你上传的饮品照片").getAttribute("src");
  await page.getByLabel("选择饮品照片").setInputFiles(photo);
  await expect
    .poll(() => page.getByAltText("你上传的饮品照片").getAttribute("src"))
    .not.toBe(firstImage);
  await page.getByRole("button", { name: "手动补充饮品" }).click();
  await expect(page.getByText("旧饮品")).toHaveCount(0);
  await expect(page.getByText("还没有饮品")).toBeVisible();
});

test("home AI configuration reaches recognition without entering the session snapshot", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "配置 AI 模型" }).click();
  const dialog = page.getByRole("dialog", { name: "AI 模型配置" });
  await expect(dialog.getByLabel("API 密钥")).toHaveValue("");
  await dialog.getByLabel("API 密钥").fill("test-only-key");
  await dialog.getByRole("button", { name: "一键填充 DeepSeek V4.1 Flash" }).click();
  await expect(dialog.getByLabel("API 地址")).toHaveValue("https://api.deepseek.com");
  await expect(dialog.getByLabel("图片识别模型")).toHaveValue("deepseek-flash");
  await expect(dialog.getByLabel("调配与资料模型")).toHaveValue("deepseek-flash");
  await expect(dialog.getByLabel("API 密钥")).toHaveValue("test-only-key");
  await dialog.getByLabel("API 地址").fill("http://127.0.0.1:3187");
  await dialog.getByLabel("图片识别模型").fill("test-vision-model");
  await dialog.getByLabel("调配与资料模型").fill("test-recipe-model");
  await dialog.getByRole("button", { name: "保存配置" }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole("button", { name: "开始调饮" }).click();
  const buffer = await sharp({
    create: { width: 40, height: 40, channels: 3, background: "#4397ab" },
  })
    .png()
    .toBuffer();
  const recognition = page.waitForRequest((request) => request.url().endsWith("/recognition"));
  await page.getByLabel("选择饮品照片").setInputFiles({
    name: "test.png",
    mimeType: "image/png",
    buffer,
  });
  const request = await recognition;
  expect(request.postDataJSON().aiConfig).toMatchObject({
    baseUrl: "http://127.0.0.1:3187",
    visionModel: "test-vision-model",
    recipeModel: "test-recipe-model",
  });
  await expect(page.getByRole("alert").filter({ hasText: "未能识别这张照片" })).toBeVisible();
  const session = await page.request.get(request.url().replace(/\/recognition$/, ""));
  expect(JSON.stringify((await session.json()).data)).not.toContain("test-only-key");
});

test("starting without a personal model opens settings before creating a session", async ({
  page,
}) => {
  await page.goto("/");
  let creates = 0;
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith("/api/virtual/sessions")) creates++;
  });
  await page.getByRole("button", { name: "开始调饮" }).click();
  const dialog = page.getByRole("dialog", { name: "AI 模型配置" });
  await expect(dialog).toBeVisible();
  expect(creates).toBe(0);
  await dialog.getByRole("button", { name: "沿用项目默认配置" }).click();
  await expect(page.getByRole("heading", { name: "拍下你的饮品" })).toBeVisible();
  expect(creates).toBe(1);
});

test("entry moves camera to center, glass right and hints down without replacing the scene", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByText("拍照开始", { exact: true })).toHaveCount(0);
  const camera = await page.locator(".home-camera").elementHandle();
  const background = await page.locator(".island-background").elementHandle();
  const before = (await page.locator(".home-camera").boundingBox())!;
  let creates = 0;
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith("/api/virtual/sessions")) creates++;
  });
  await startWithDefaultModel(page);
  await expect(page.locator("main")).toHaveAttribute("data-entry-phase", "capture");
  await expect
    .poll(() =>
      page.locator(".home-camera").evaluate((element) => element.getBoundingClientRect().x),
    )
    .toBeGreaterThan(before.x + 10);
  await expect(page.getByRole("button", { name: "拍一张", exact: true })).toBeVisible();
  await screenshot(page, "entry-capture-mobile");
  expect(await camera!.evaluate((element) => element.isConnected)).toBe(true);
  expect(await background!.evaluate((element) => element.isConnected)).toBe(true);
  await expect(page).toHaveURL(/\/$/);
  const after = (await page.locator(".home-camera").boundingBox())!;
  expect(Math.abs(after.x + after.width / 2 - 195)).toBeLessThan(2);
  expect(after.y + after.height).toBeLessThan(
    (await page.locator(".entry-capture-actions").boundingBox())!.y - 8,
  );
  expect((await page.locator(".home-glass").boundingBox())!.x).toBeGreaterThan(390);
  expect((await page.locator(".home-flow").boundingBox())!.y).toBeGreaterThan(844);
  await page.getByRole("button", { name: "返回首页" }).click();
  await expect(page.locator("main")).toHaveAttribute("data-entry-phase", "home");
  await screenshot(page, "entry-return-mobile");
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole("button", { name: "开始调饮" }).focus();
  await startWithDefaultModel(page);
  await screenshot(page, "entry-capture-desktop");
  expect(await page.locator("main").evaluate((element) => element.scrollLeft)).toBe(0);
  expect(creates).toBe(1);
  const desktop = (await page.locator(".home-camera").boundingBox())!;
  expect(Math.abs(desktop.x + desktop.width / 2 - 640)).toBeLessThan(2);
  await page.setViewportSize({ width: 466, height: 704 });
  await screenshot(page, "entry-capture-short");
  const short = (await page.locator(".home-camera").boundingBox())!;
  expect(short.y + short.height).toBeLessThan(
    (await page.locator(".entry-capture-actions").boundingBox())!.y - 8,
  );
  await page.getByRole("button", { name: "返回首页" }).click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await startWithDefaultModel(page);
  await expect(page.getByRole("button", { name: "拍一张", exact: true })).toBeVisible();
  expect(
    await page.locator(".home-camera").evaluate((element) => element.getAnimations().length),
  ).toBe(0);
});

test("fifty long names scroll inside confirmation without hiding actions", async ({
  page,
  request,
}) => {
  const created = await request.post("/api/virtual/sessions", {
    data: { requestId: randomUUID(), flowVersion: "hainan_virtual_v1" },
  });
  let session: VirtualSession = (await created.json()).data;
  const command = async (action: string, data = {}) => {
    const response = await request.post(`/api/virtual/sessions/${session.id}/${action}`, {
      data: { requestId: randomUUID(), expectedVersion: session.version, ...data },
    });
    expect(response.ok()).toBe(true);
    session = (await response.json()).data;
  };
  await command("manual");
  for (let index = 1; index <= 50; index++) {
    await command("add-drink", {
      name: `测试饮品${index} ${"LongName".repeat(10)}`,
      liquid: true,
      alcohol: false,
      abv: 0,
    });
  }
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`/mix/${session.id}`);
  await expect(page.locator(".confirm-row")).toHaveCount(50);
  const list = page.locator(".drink-list");
  expect(await list.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
  await page.locator(".confirm-row").last().scrollIntoViewIfNeeded();
  await expect(page.getByRole("button", { name: "没问题，继续" })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await screenshot(page, "confirm-fifty-mobile");
});
