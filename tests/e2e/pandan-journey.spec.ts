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
  if (!process.env.PANDAN_QA_DIR) return;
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
test("seven scenes: touch/mouse, invalid drop, separate unlocks, precision mix, recipe and replay", async ({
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
  await page.getByRole("button", { name: "关闭讲解" }).click();
  await page.getByRole("button", { name: "小鸟讲解" }).click();
  await expect(page.locator(".tea-speech")).toBeVisible();
  await drag(page, [340, 1070], [350, 900]);
  await expect(page.getByTestId("pandan-stage")).toHaveAttribute("data-accepted", "false");
  const cdp = await context.newCDPSession(page),
    a = await coords(page, 350, 900),
    b = await coords(page, 650, 1370);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [a] });
  for (let i = 1; i <= 12; i++)
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: a.x + ((b.x - a.x) * i) / 12, y: a.y + ((b.y - a.y) * i) / 12 }],
    });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await scene(page, 1);
  await snapshot(page, "pandan-02-juice");
  await drag(page, [235, 1400], [472, 905]);
  await scene(page, 2);
  await drag(page, [660, 1300], [470, 1177], false);
  await expect(page.getByTestId("pandan-stage")).toHaveAttribute("data-pouring", "true");
  await snapshot(page, "pandan-03-filter");
  await expect(page.getByRole("heading", { name: "斑兰原液已解锁" })).toBeVisible({
    timeout: 10000,
  });
  await page.mouse.up();
  expect((await saved(page)).liquidIds).toEqual(["hainan-pandan-liquid"]);
  expect((await saved(page)).recipeIds).toEqual([]);
  await page.getByRole("button", { name: /继续制作椰奶/ }).click();
  await scene(page, 3);
  await snapshot(page, "pandan-04-coconut");
  await drag(page, [350, 1010], [650, 1370]);
  await scene(page, 4);
  await snapshot(page, "pandan-05-crack");
  await page.getByTestId("pandan-object").click();
  await scene(page, 5);
  await snapshot(page, "pandan-06-milk");
  await drag(page, [235, 1400], [472, 905]);
  await expect(page.getByRole("heading", { name: "椰奶已解锁" })).toBeVisible();
  expect((await saved(page)).liquidIds).toEqual(["hainan-pandan-liquid", "hainan-coconut-milk"]);
  expect((await saved(page)).recipeIds).toEqual([]);
  await page.getByRole("button", { name: /继续制作斑兰椰奶/ }).click();
  await scene(page, 6);
  await snapshot(page, "pandan-07-mix-start");
  await drag(page, [660, 1270], [470, 1137], false);
  await expect
    .poll(async () => Number(await page.getByTestId("pandan-stage").getAttribute("data-pandan-ml")))
    .toBeGreaterThan(10);
  await page.mouse.up();
  const partial = await page.getByTestId("pandan-stage").getAttribute("data-pandan-ml");
  await page.waitForTimeout(150);
  await expect(page.getByTestId("pandan-stage")).toHaveAttribute("data-pandan-ml", partial!);
  // Re-grab at the retained position; leaving the cup mouth must stop immediately.
  await drag(page, [470, 1137], [700, 1300], false);
  await expect(page.getByTestId("pandan-stage")).toHaveAttribute("data-pouring", "false");
  const target = await coords(page, 470, 1137);
  await page.mouse.move(target.x, target.y, { steps: 12 });
  await expect(page.getByTestId("pandan-stage")).toHaveAttribute("data-active-liquid", "1", {
    timeout: 10000,
  });
  await expect(page.getByTestId("pandan-stage")).toHaveAttribute("data-pandan-ml", "120.00");
  await expect(page.getByTestId("pandan-stage")).toHaveAttribute("data-coconut-ml", "0.00");
  await page.mouse.up();
  await drag(page, [660, 1270], [470, 1137], false);
  await snapshot(page, "pandan-07-coconut-pour");
  await expect(page.getByRole("heading", { name: "斑兰椰奶已完成" })).toBeVisible({
    timeout: 10000,
  });
  await page.mouse.up();
  await expect(page.getByTestId("pandan-stage")).toHaveAttribute("data-coconut-ml", "120.00");
  await snapshot(page, "pandan-08-completed-390");
  const earned = await saved(page);
  expect(earned.recipeIds).toEqual(["pandan-coconut"]);
  await page.reload();
  await expect(page.getByTestId("pandan-stage")).toHaveAttribute("data-coconut-ml", "120.00");
  await page.getByRole("link", { name: /使用这份配方/ }).click();
  await expect(page.getByRole("heading", { name: "调一杯，试试看" })).toBeVisible({
    timeout: 20000,
  });
  await expect(page.getByLabel("配方参考来源")).toContainText("未经实饮验证");
  await snapshot(page, "pandan-recipe-loaded");
  const url = page.url();
  const session = await (
    await page.request.get(`/api/virtual/sessions/${url.split("/").pop()}`)
  ).json();
  expect(session.data.draft.portions.map((p: { amountMl: number }) => p.amountMl)).toEqual([
    120, 120,
  ]);
  const simulation = await page.request.post(
    "/api/virtual/sessions/" + session.data.id + "/simulations",
    {
      data: {
        requestId: crypto.randomUUID(),
        expectedVersion: session.data.version,
        draftVersion: session.data.draft.version,
      },
    },
  );
  expect(simulation.ok()).toBe(true);
  await page.reload();
  await page.getByRole("button", { name: "按步骤实际制作" }).click();
  await expect(page.getByLabel("配方参考来源")).toContainText("未经实饮验证");
  await expect(page.getByRole("link", { name: "斑兰原液", exact: true })).toHaveAttribute(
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
  await scene(page, 6);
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
  await expect(page.getByRole("heading", { name: "斑兰原液已解锁" })).toBeVisible();
  await page.reload();
  await scene(page, 3);
  await page.goto("/");
  await page.getByRole("button", { name: "已解锁", exact: true }).click();
  await expect(page.locator(".map-collection-heading")).toContainText("1 / 5");
  await expect(page.locator('.map-collection-card[data-unlocked="true"]')).toHaveCount(1);
  await expect(page.locator(".map-recipe-status")).toContainText("制作成杯后解锁");
  await page.goto("/farm/pandan");
  await scene(page, 3);
  for (let i = 3; i < 6; i++) {
    await page.getByTestId("pandan-object").focus();
    await page.keyboard.press("Enter");
    if (i < 5) await scene(page, i + 1);
  }
  await expect(page.getByRole("heading", { name: "椰奶已解锁" })).toBeVisible();
  await page.getByRole("button", { name: /继续制作斑兰椰奶/ }).click();
  await scene(page, 6);
  await page.getByTestId("pandan-object").focus();
  await page.keyboard.down("Space");
  await expect
    .poll(async () => Number(await page.getByTestId("pandan-stage").getAttribute("data-pandan-ml")))
    .toBeGreaterThan(5);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect(page.getByTestId("pandan-stage")).toHaveAttribute("data-pouring", "false");
  await page.keyboard.up("Space");
  await page.reload();
  await scene(page, 6);
  await expect(page.getByTestId("pandan-stage")).toHaveAttribute("data-pandan-ml", "0.00");
  await snapshot(page, "pandan-mix-360");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await snapshot(page, "pandan-desktop");
  const box = await page.locator(".pandan-page").boundingBox();
  expect(Math.abs(box!.x + box!.width / 2 - 720)).toBeLessThan(2);
});
