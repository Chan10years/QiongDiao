import { test, expect, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
async function scene(page: Page, index: number) {
  await expect(page.getByTestId("pandan-stage")).toHaveAttribute("data-scene", String(index), {
    timeout: 18000,
  });
}
async function coords(page: Page, x: number, y: number) {
  return page.getByTestId("pandan-stage").evaluate(
    (el, p) => {
      const q = new DOMPoint(p.x, p.y).matrixTransform((el as SVGSVGElement).getScreenCTM()!);
      return { x: q.x, y: q.y };
    },
    { x, y },
  );
}
async function drag(page: Page, from: [number, number], to: [number, number], release = true) {
  const a = await coords(page, ...from),
    b = await coords(page, ...to);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 12 });
  if (release) await page.mouse.up();
}
async function snapshot(page: Page, name: string) {
  // Interaction anchors must settle even when screenshot output is disabled.
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().iterations === 1)
        .map((animation) => animation.finished.catch(() => {})),
    );
    await Promise.all(
      [...document.querySelectorAll<SVGImageElement>("svg image")].map(async (e) => {
        const i = new Image();
        i.src = e.href.baseVal;
        await i.decode();
      }),
    );
  });
  if (!process.env.PANDAN_QA_DIR) return;
  await mkdir(process.env.PANDAN_QA_DIR, { recursive: true });
  await page.screenshot({
    path: `${process.env.PANDAN_QA_DIR}/${name}.png`,
    fullPage: true,
    style: "nextjs-portal{visibility:hidden}",
  });
}
async function saved(page: Page) {
  const id = await page.evaluate(() => sessionStorage.getItem("hainan:experience:session"));
  return (await (await page.request.post("/api/virtual/experiences", { data: { id } })).json())
    .data;
}
async function skipTo(page: Page, index: number) {
  await page.goto("/farm/pandan");
  await scene(page, 0);
  const value = await saved(page);
  for (let step = 0; step < index; step++)
    expect(
      (
        await page.request.post("/api/virtual/experiences", {
          data: { id: value.id, originId: "pandan", step },
        })
      ).ok(),
    ).toBe(true);
  await page.reload();
  await scene(page, index);
}
test("six scenes: touch/mouse, ingredient unlocks, leaf handoff, workbench mixing and replay", async ({
  page,
  context,
}) => {
  test.setTimeout(100000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/farm/pandan");
  await scene(page, 0);
  await snapshot(page, "pandan-01-harvest-390");
  await expect(page.locator('ellipse[stroke-dasharray="6 12"]')).toHaveCount(0);
  const harvestedLeaf = await page.getByTestId("pandan-object").elementHandle();
  await page.getByRole("button", { name: "关闭讲解" }).click();
  await page.getByRole("button", { name: "小鸟讲解" }).click();
  await expect(page.locator(".tea-speech")).toBeVisible();
  await drag(page, [280, 1175], [350, 900]);
  await expect(page.getByTestId("pandan-stage")).toHaveAttribute("data-accepted", "false");
  const cdp = await context.newCDPSession(page),
    a = await coords(page, 350, 900),
    b = await coords(page, 577.5, 1450);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [a] });
  for (let i = 1; i <= 12; i++)
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: a.x + ((b.x - a.x) * i) / 12, y: a.y + ((b.y - a.y) * i) / 12 }],
    });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(page.getByTestId("pandan-object")).toHaveClass(/pandan-tuft-landing/);
  await expect(page.getByTestId("pandan-object")).toHaveCSS("animation-name", "pandan-tuft-land");
  expect(
    await harvestedLeaf!.evaluate(
      (el) => el === document.querySelector('[data-testid="pandan-object"]'),
    ),
  ).toBe(true);
  await expect(page.getByTestId("pandan-object").locator("image")).toHaveAttribute(
    "href",
    /harvest-tuft.webp/,
  );
  if (process.env.PANDAN_QA_DIR) {
    await page.waitForTimeout(610);
    await page.screenshot({
      path: `${process.env.PANDAN_QA_DIR}/pandan-01-landed.png`,
      fullPage: true,
    });
  }
  await scene(page, 1);
  await expect(page.locator(".tea-pack-table")).toHaveCSS("animation-name", "tea-table-enter");
  await expect(page.locator(".tea-pack-table")).toHaveCSS("animation-delay", "0s");
  await expect(page.locator('[data-layer="packing-shrubs"]')).toHaveCSS("animation-delay", "0.65s");
  await expect(page.locator('[data-layer="packing-shrubs"]')).toHaveCSS(
    "animation-name",
    "tea-table-enter",
  );
  await snapshot(page, "pandan-02-juice");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await snapshot(page, "pandan-02-juice-desktop");
  await page.setViewportSize({ width: 390, height: 844 });
  await drag(page, [350, 1400], [527, 771]);
  await expect(page.getByTestId("pandan-stage")).toHaveAttribute("data-accepted", "true");
  await expect(page.locator('[data-layer="pandan-juice-stream"]')).toBeVisible();
  await expect(
    page.locator('.pandan-juice-equipment-entry [data-layer="lychee-hopper-front"]'),
  ).toHaveCount(1);
  await expect
    .poll(async () =>
      Number(await page.getByTestId("pandan-juice-scene").getAttribute("data-progress")),
    )
    .toBeGreaterThan(0.3);
  if (process.env.PANDAN_QA_DIR)
    await page.screenshot({
      path: process.env.PANDAN_QA_DIR + "/pandan-02-juicing.png",
      fullPage: true,
    });
  await scene(page, 2);
  await snapshot(page, "pandan-03-filter-rest");
  expect(
    await page.getByTestId("pandan-object").evaluate((kettle) => {
      const cup = document.querySelector(".pandan-filter-cup-entry")!;
      return Boolean(kettle.compareDocumentPosition(cup) & Node.DOCUMENT_POSITION_FOLLOWING);
    }),
  ).toBe(true);
  await expect(page.locator(".pandan-filter-cup-entry")).toHaveCSS(
    "animation-name",
    "tea-tray-enter",
  );
  await expect(page.getByTestId("pandan-object").locator("text")).toHaveCount(0);
  const pouringKettle = await page.getByTestId("pandan-object").elementHandle();
  await drag(page, [640, 1210], [548.4, 1165.2], false);
  await expect(page.getByTestId("pandan-stage")).toHaveAttribute("data-pouring", "true");
  await expect(page.locator('[data-layer="pandan-filter-stream"]')).toBeVisible();
  await snapshot(page, "pandan-03-filter");
  await expect(page.getByRole("heading", { name: "斑斓原液已解锁" })).toBeVisible({
    timeout: 10000,
  });
  await page.mouse.up();
  await expect(page.locator(".pandan-kettle-return")).toBeVisible();
  expect(
    await pouringKettle!.evaluate(
      (node) => node === document.querySelector(".pandan-kettle-return"),
    ),
  ).toBe(true);
  await expect(page.locator(".pandan-kettle-return")).toHaveCSS(
    "transform",
    "matrix(1, 0, 0, 1, 640, 1210)",
  );
  await expect(page.locator(".pandan-sieve-exit")).toHaveCSS(
    "transform",
    "matrix(1, 0, 0, 1, -720, 0)",
  );
  await snapshot(page, "pandan-03-kettle-returned");
  expect((await saved(page)).liquidIds).toEqual(["hainan-pandan-liquid"]);
  expect((await saved(page)).recipeIds).toEqual([]);
  await page.getByRole("button", { name: /继续制作椰奶/ }).click();
  await expect(page.getByTestId("circle-transition")).toHaveAttribute("data-phase", "closing");
  await scene(page, 3);
  await expect(page.getByTestId("circle-transition")).toBeHidden();
  await snapshot(page, "pandan-04-coconut");
  await expect(page.locator('image[href="/art/agriculture/pandan/palm-fruited.webp"]')).toHaveCount(
    1,
  );
  await expect(page.locator('[data-layer="coconut-cluster"]')).toHaveCount(0);
  const coconutNode = await page.getByTestId("pandan-object").elementHandle();
  await drag(page, [318, 850], [530, 1400]);
  await expect(page.getByTestId("pandan-object")).toHaveClass(/pandan-coconut-landing/);
  expect(
    await coconutNode!.evaluate(
      (node) => node === document.querySelector('[data-testid="pandan-object"]'),
    ),
  ).toBe(true);
  if (process.env.PANDAN_QA_DIR) {
    await page.waitForTimeout(660);
    await page.screenshot({
      path: process.env.PANDAN_QA_DIR + "/coconut-landed.png",
      fullPage: true,
    });
  }
  await scene(page, 4);
  await expect(page.locator(".tea-pack-table")).toHaveCSS("animation-name", "tea-table-enter");
  await expect(page.locator('[data-layer="packing-shrubs"]')).toHaveCSS("animation-delay", "0.65s");
  await snapshot(page, "pandan-05-crack");
  await expect(page.locator('.pandan-crack-pile image[href$="coconut-pile.webp"]')).toHaveCount(1);
  await expect(page.locator('.pandan-crack-pile image[href$="coconut.webp"]')).toHaveCount(0);
  await expect(page.getByTestId("pandan-object")).toHaveCSS("filter", /drop-shadow/);
  await page.getByTestId("pandan-object").click();
  await expect(page.getByTestId("pandan-crack-scene")).toHaveClass(/is-opening/);
  if (process.env.PANDAN_QA_DIR) {
    await page.waitForTimeout(1850);
    await page.screenshot({
      path: process.env.PANDAN_QA_DIR + "/coconut-open-centered.png",
      fullPage: true,
    });
  }
  await expect(page.getByTestId("pandan-milk-arrival")).toHaveCSS("animation-delay", "2.5s");
  const milkTransform = await page
    .locator('[data-layer="pandan-milk-machine"]')
    .getAttribute("transform");
  await scene(page, 5);
  await expect(page.locator('[data-layer="pandan-milk-machine"]')).toHaveAttribute(
    "transform",
    milkTransform!,
  );
  await snapshot(page, "pandan-06-milk");
  await expect(page.locator('[data-layer="pandan-juice-cup"]')).toBeVisible();
  await drag(page, [350, 1400], [526.6, 771]);
  await expect(page.locator('[data-layer="pandan-juice-stream"]')).toBeVisible();
  await expect(page.getByRole("heading", { name: "椰奶已解锁" })).toBeVisible({ timeout: 10000 });
  expect((await saved(page)).liquidIds).toEqual(["hainan-pandan-liquid", "hainan-coconut-milk"]);
  const earned = await saved(page);
  expect(earned.recipeIds).toEqual(["pandan-coconut"]);
  await page.reload();
  await scene(page, 5);
  await page.getByRole("link", { name: /去调饮/ }).click();
  await expect(page.getByTestId("circle-transition")).toHaveAttribute("data-phase", "closing");
  await expect(page.getByRole("heading", { name: "调一杯，试试看" })).toBeVisible({
    timeout: 20000,
  });
  await expect(page.getByLabel("配方参考来源")).toHaveCount(0);
  await snapshot(page, "pandan-recipe-loaded");
  const url = page.url();
  const session = await (
    await page.request.get(`/api/virtual/sessions/${url.split("/").pop()}`)
  ).json();
  expect(session.data.draft.portions.map((p: { amountMl: number }) => p.amountMl)).toEqual([
    120, 120,
  ]);
  await expect(page.getByTestId("pandan-mix-guide")).toContainText("120 ml");
  await page.getByRole("button", { name: "确认注入斑斓原液", exact: true }).first().click();
  await expect(page.getByTestId("pandan-mix-guide")).toContainText("接着确认注入椰奶", {
    timeout: 15000,
  });
  await expect(page.getByRole("img", { name: "直身杯，120 毫升", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "确认注入椰奶", exact: true }).first().click();
  await expect(page.getByRole("heading", { name: "这一杯，会是什么味道？" })).toBeVisible({
    timeout: 15000,
  });
  const generated = (
    await (await page.request.get(`/api/virtual/sessions/${page.url().split("/").pop()}`)).json()
  ).data.result;
  expect(generated).toMatchObject({
    totalMl: 240,
    cup: { capacityMl: 300 },
    referenceRecipe: { name: "斑斓椰奶" },
  });
  expect(generated.portions).toEqual([
    { materialId: "hainan-pandan-liquid", amountMl: 120 },
    { materialId: "hainan-coconut-milk", amountMl: 120 },
  ]);
  await page.reload();
  await expect(page.getByRole("heading", { name: "这一杯，会是什么味道？" })).toBeVisible();
  const restored = (
    await (await page.request.get(`/api/virtual/sessions/${page.url().split("/").pop()}`)).json()
  ).data.result;
  expect(restored).toEqual(generated);
  await page.getByRole("button", { name: "按步骤实际制作" }).click();
  await expect(page.getByLabel("配方参考来源")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "斑斓原液", exact: true })).toHaveAttribute(
    "href",
    /homemade-pandan-juice/,
  );
  await expect(page.getByRole("link", { name: "椰奶", exact: true })).toHaveAttribute(
    "href",
    /homemade-coconut-milk/,
  );
  await expect(page.getByRole("checkbox")).toHaveCount(2);
  await expect(page.locator(".making-content")).toBeInViewport();
  await snapshot(page, "pandan-making-guide");
  await page.goto("/farm/pandan");
  await scene(page, 5);
  await page.getByRole("button", { name: "重新体验" }).click();
  await scene(page, 0);
  await expect(page.getByTestId("pandan-stage")).toHaveAttribute("data-accepted", "false");
  expect((await saved(page)).recipeIds).toEqual(earned.recipeIds);
  expect(errors).toEqual([]);
});
test("360px keyboard/reduced motion: retry saving, resume next scene, interrupt and reset unfinished mix", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await skipTo(page, 2);
  let failed = false;
  await page.route("**/api/virtual/experiences", async (route) => {
    const body = route.request().postDataJSON();
    if (body.originId === "pandan" && body.step === 2 && !failed) {
      failed = true;
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: { message: "保存失败，请重试。" } }),
      });
    } else await route.continue();
  });
  await page.getByTestId("pandan-object").focus();
  await page.keyboard.down("Enter");
  await expect(page.getByRole("button", { name: "重试保存进度" })).toBeVisible({ timeout: 10000 });
  await page.keyboard.up("Enter");
  await page.getByRole("button", { name: "重试保存进度" }).click();
  await expect(page.getByRole("heading", { name: "斑斓原液已解锁" })).toBeVisible();
  await page.reload();
  await scene(page, 3);
  await page.goto("/");
  await page.getByRole("button", { name: "已解锁", exact: true }).click();
  await expect(page.locator(".map-collection-heading")).toContainText("1 / 5");
  await expect(page.locator('.map-collection-card[data-unlocked="true"]')).toHaveCount(1);
  await expect(page.locator(".map-recipe-status")).toContainText("原料备齐后解锁");
  await page.goto("/farm/pandan");
  await scene(page, 3);
  for (let i = 3; i < 6; i++) {
    await page.getByTestId("pandan-object").focus();
    await page.keyboard.press("Enter");
    if (i < 5) await scene(page, i + 1);
  }
  await expect(page.getByRole("heading", { name: "椰奶已解锁" })).toBeVisible({ timeout: 10000 });
  await page.getByRole("link", { name: /去调饮/ }).click();
  await expect(page.getByTestId("pandan-mix-guide")).toBeVisible({ timeout: 20000 });
  await snapshot(page, "pandan-workbench-360");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await snapshot(page, "pandan-workbench-desktop");
});

test("pandan reading follows all six scenes without changing progress", async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/farm/pandan");
  await scene(page, 0);
  const titles = [
    "林下一丛香叶",
    "把叶香留在水里",
    "一滤之后的清香",
    "椰壳里的两种原料",
    "打开果实的另一面",
    "两份原料，一杯新味",
  ];
  for (let index = 0; index < titles.length; index++) {
    await scene(page, index);
    const before = await saved(page);
    const object = page.getByTestId("pandan-object");
    await expect(object).toHaveCSS("filter", /drop-shadow/);
    await page.getByRole("link", { name: "了解这一幕" }).click();
    await expect(page.locator("#farm-reading-heading")).toBeFocused();
    await expect(page.locator("#farm-reading-heading")).toHaveText(titles[index]);
    await expect(
      page.getByRole("navigation", { name: "讲解章节" }).getByRole("button"),
    ).toHaveCount(index + 1);
    const picture = page.locator(".farm-reading img");
    await expect
      .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBeGreaterThan(0);
    if (index > 0) {
      await page.getByRole("navigation", { name: "讲解章节" }).getByRole("button").first().click();
      await expect(page.locator("#farm-reading-heading")).toHaveText(titles[0]);
    }
    expect((await saved(page)).progress).toEqual(before.progress);
    await page.getByRole("link", { name: "返回本幕互动" }).click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(3);
    await snapshot(page, `pandan-reading-${index}`);
    if (index < 5) {
      expect(
        (
          await page.request.post("/api/virtual/experiences", {
            data: { id: before.id, originId: "pandan", step: index },
          })
        ).ok(),
      ).toBe(true);
      await page.reload();
    }
  }
});

// The query string requests a recipe; it must never grant ingredients or bypass the farm.
test("direct pandan recipe link stays usable but cannot bypass ingredient unlocks", async ({
  page,
}) => {
  const load = page.waitForResponse(
    (response) => response.url().endsWith("/load-recipe") && response.request().method() === "POST",
  );
  await page.goto("/mix?preset=pandan&recipe=pandan-coconut");
  const denied = await load;
  expect(denied.status()).toBe(403);
  expect((await denied.json()).error.code).toBe("RECIPE_LOCKED");
  await expect(page.getByRole("heading", { name: "选择调饮材料" })).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "尚未核验或解锁" })).toBeVisible();
  await expect(page.getByTestId("pandan-mix-guide")).toHaveCount(0);
  await page.getByRole("button", { name: "手动补充饮品", exact: true }).click();
  await expect(page.getByRole("heading", { name: "是这些饮品吗？" })).toBeVisible();
});
