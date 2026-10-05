import { test, expect, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";

async function coords(page: Page, x: number, y: number) {
  return page.getByTestId("origin-stage").evaluate(
    (node, p) => {
      const a = new DOMPoint(p.x, p.y).matrixTransform((node as SVGSVGElement).getScreenCTM()!);
      return { x: a.x, y: a.y };
    },
    { x, y },
  );
}
async function drag(page: Page, from: [number, number], to: [number, number], release = true) {
  const a = await coords(page, ...from),
    b = await coords(page, ...to);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 15 });
  if (release) await page.mouse.up();
}
async function shot(page: Page, name: string) {
  if (!process.env.ORIGIN_QA_DIR) return;
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      document
        .getAnimations()
        .filter(
          (a) => Number(a.effect?.getComputedTiming().endTime) < 6000 && a.playState === "running",
        )
        .map((a) => a.finished.catch(() => {})),
    );
    await Promise.all(
      [...document.querySelectorAll<SVGImageElement>("svg image")].map(async (el) => {
        const i = new Image();
        i.src = el.href.baseVal;
        await i.decode();
      }),
    );
  });
  await mkdir(process.env.ORIGIN_QA_DIR, { recursive: true });
  await page.screenshot({
    path: `${process.env.ORIGIN_QA_DIR}/${name}.png`,
    fullPage: true,
    style: "nextjs-portal{visibility:hidden}",
  });
}
async function scene(page: Page, n: number) {
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-scene", String(n), {
    timeout: 15000,
  });
}
async function skipTo(page: Page, origin: string, n: number) {
  await page.goto(`/farm/${origin}`);
  await scene(page, 0);
  const id = await page.evaluate(() => sessionStorage.getItem("hainan:experience:session"));
  for (let step = 0; step < n; step++)
    expect(
      (
        await page.request.post("/api/virtual/experiences", {
          data: { id, originId: origin, step },
        })
      ).ok(),
    ).toBe(true);
  await page.reload();
  await scene(page, n);
}
test("coffee: real drag, wrong drop, interrupted pour, unlock, replay and leaf navigation", async ({
  page,
}) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/farm/coffee");
  await scene(page, 0);
  await expect(page.locator(".farm-progress,.farm-actions,.scene-panel")).toHaveCount(0);
  await shot(page, "coffee-1");
  await page.getByRole("button", { name: "关闭讲解" }).click();
  await drag(page, [320, 1030], [650, 820]);
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-accepted", "false");
  await drag(page, [650, 820], [587, 1325]);
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-accepted", "true");
  await scene(page, 1);
  await shot(page, "coffee-2");
  await page.reload();
  await scene(page, 1);
  await drag(page, [220, 1310], [280, 1050]);
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-accepted", "false");
  await drag(page, [220, 1310], [590, 930]);
  await scene(page, 2);
  await shot(page, "coffee-3");
  await drag(page, [655, 1250], [468, 1100], false);
  await page.waitForTimeout(500);
  await page.mouse.up();
  const water = await page.getByTestId("origin-stage").getAttribute("data-water");
  expect(Number(water)).toBeGreaterThan(0);
  expect(Number(water)).toBeLessThan(1);
  await page.waitForTimeout(200);
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-water", water!);
  await drag(page, [655, 1250], [468, 1100], false);
  await page.waitForTimeout(3200);
  await page.mouse.up();
  await expect(page.getByRole("heading", { name: "兴隆咖啡液已备好" })).toBeVisible({
    timeout: 10000,
  });
  await shot(page, "coffee-complete");
  await page.reload();
  await expect(page.getByRole("heading", { name: "兴隆咖啡液已备好" })).toBeVisible();
  await page.getByRole("button", { name: "重新体验" }).click();
  await scene(page, 0);
  await page.getByRole("button", { name: "返回地图", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId("circle-transition")).toBeHidden();
  expect(errors).toEqual([]);
});
test("lychee: touch picking, peel cancellation, seed removal, juice and mix transition", async ({
  page,
  context,
}) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/farm/lychee");
  await scene(page, 0);
  await shot(page, "lychee-1");
  await expect(page.locator('.lychee-harvest image[href$="branch.png"]')).toHaveCount(1);
  // The anchor is above the fruit body; drop bounds follow the new visible basket opening.
  await drag(page, [434, 885], [690, 1050]);
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-accepted", "false");
  await expect(page.locator(".lychee-harvest")).toHaveAttribute("data-detached", "true");
  await expect(page.locator(".lychee-drag-guide")).toHaveCount(0);
  const cdp = await context.newCDPSession(page),
    a = await coords(page, 690, 1050),
    b = await coords(page, 430, 1445);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: a.x, y: a.y }],
  });
  for (let i = 1; i <= 12; i++)
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: a.x + ((b.x - a.x) * i) / 12, y: a.y + ((b.y - a.y) * i) / 12 }],
    });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-accepted", "true");
  await expect(page.locator(".lychee-fruit-land")).toHaveCount(1);
  await expect(page.getByTestId("lychee-peel-transition")).toBeVisible();
  await expect(page.locator(".lychee-orchard-left,.lychee-orchard-right")).toHaveCount(0);
  await expect(page.locator('[data-layer="lychee-backdrop"]')).toHaveCount(1);
  await expect(page.locator('[data-layer="lychee-backdrop"]')).toHaveCSS("transform", "none");
  await expect(page.locator(".lychee-peel-arrival .lychee-table-rise")).toBeVisible();
  await expect(page.locator('image[href$="lychee-cluster.webp"]')).toHaveCount(0);
  await scene(page, 1);
  await expect(page.locator(".tea-pack-table,.tea-pack-foreground")).toHaveCount(0);
  await expect(page.locator('[data-layer="peel-basket"]')).toHaveAttribute(
    "href",
    "/art/agriculture/tea/tray.png",
  );
  await expect(page.locator('[data-layer="packing-shrubs"]')).toHaveAttribute(
    "href",
    "/art/agriculture/tea/packing-shrubs.png",
  );
  await expect(page.locator('[data-layer="lychee-backdrop"]')).toHaveAttribute(
    "href",
    "/art/agriculture/lychee/orchard.png",
  );
  await shot(page, "lychee-2");
  await expect(page.locator('[data-layer="passive-lychee-pile"]')).toHaveCount(1);
  await expect(page.getByTestId("lychee-peel-scene").getByRole("button")).toHaveCount(1);
  await drag(page, [575, 1260], [645, 1260], false);
  await shot(page, "lychee-half-open");
  await page.mouse.up();
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-accepted", "false");
  // A touch starting on the left side must peel without reaching the screen edge.
  const peelStart = await coords(page, 575, 1260),
    peelEnd = await coords(page, 685, 1260);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [peelStart] });
  for (let i = 1; i <= 12; i++)
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: peelStart.x + ((peelEnd.x - peelStart.x) * i) / 12, y: peelStart.y }],
    });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-accepted", "true");
  await expect(page.locator(".origin-seed-out")).toBeVisible();
  await expect(page.locator(".lychee-seed-from-flesh").locator("..")).toHaveAttribute(
    "transform",
    "translate(620 1260)",
  );
  await expect(page.getByTestId("lychee-peel-scene")).toHaveAttribute("data-exiting", "true");
  await expect(page.locator(".lychee-pile-exit")).toHaveCSS("animation-name", "lychee-pile-leave");
  await expect(page.locator(".lychee-tray-exit")).toHaveCSS("animation-name", "lychee-tray-leave");
  await shot(page, "lychee-peeling");
  await scene(page, 2);
  await shot(page, "lychee-3");
  await expect(page.locator('[data-layer="lychee-worktable"]')).toHaveAttribute(
    "href",
    "/art/agriculture/lychee/peel-table-v2.png",
  );
  await expect(page.locator(".lychee-table-rise")).toHaveCSS("animation-name", "none");
  await expect(page.locator(".lychee-landscape-rise")).toHaveCSS("animation-name", "none");
  await expect(page.locator('[data-layer="juice-machine-entry"]')).toHaveCSS(
    "animation-name",
    "lychee-slide-right",
  );
  await page.locator('[data-layer="juice-dish-entry"]').evaluate(async (node) => {
    await Promise.all(node.getAnimations().map((animation) => animation.finished));
  });
  await drag(page, [400, 1430], [330, 1300]);
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-accepted", "false");
  await drag(page, [400, 1430], [474, 740]);
  await expect(page.locator(".origin-stream")).toBeVisible();
  await shot(page, "lychee-juice-flow");
  await expect(page.getByRole("heading", { name: "永兴荔枝汁已备好" })).toBeVisible({
    timeout: 10000,
  });
  await shot(page, "lychee-complete");
  await page.getByRole("link", { name: "去调饮" }).click();
  await expect(page).toHaveURL(/\/mix\//, { timeout: 15000 });
  await expect(page.getByTestId("circle-transition")).toBeHidden({ timeout: 15000 });
  await expect(page.getByText("选择调饮材料", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
test("save failure stays put, retry submits once and narrow reduced-motion keyboard flow works", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  let failures = 0,
    submissions = 0;
  await page.route("**/api/virtual/experiences", async (route) => {
    const body = route.request().postDataJSON();
    if (body.originId === "coffee" && body.step === 0) {
      submissions++;
      if (failures++ === 0) {
        await route.fulfill({ status: 503, json: { error: { message: "保存暂时失败" } } });
        return;
      }
    }
    await route.continue();
  });
  await page.goto("/farm/coffee");
  await scene(page, 0);
  const fruit = page.getByRole("button", { name: "采摘成熟咖啡果" });
  await fruit.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(page.locator(".origin-save-error")).toContainText("保存暂时失败", {
    timeout: 12000,
  });
  await scene(page, 0);
  expect(submissions).toBe(1);
  await page.getByRole("button", { name: "重试保存进度" }).click();
  await scene(page, 1);
  expect(submissions).toBe(2);
  await page.getByRole("button", { name: "倾倒生豆" }).focus();
  await page.keyboard.press("Enter");
  await scene(page, 2);
  await page.getByRole("button", { name: "提壶注水" }).focus();
  await page.keyboard.down("Space");
  await page.waitForTimeout(3300);
  await page.keyboard.up("Space");
  await expect(page.getByRole("heading", { name: "兴隆咖啡液已备好" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await shot(page, "coffee-narrow");
});
test("pointer cancellation cannot process material and leaving cancels pending completion", async ({
  page,
}) => {
  await skipTo(page, "lychee", 2);
  const bowl = page.getByRole("button", { name: "倾倒去核果肉" });
  await page.locator('[data-layer="juice-dish-entry"]').evaluate(async (node) => {
    await Promise.all(node.getAnimations().map((animation) => animation.finished));
  });
  await drag(page, [400, 1430], [474, 740], false);
  await bowl.dispatchEvent("pointercancel", { pointerId: 1 });
  await page.mouse.up();
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-accepted", "false");
  await drag(page, [400, 1430], [474, 740]);
  await page.getByRole("button", { name: "返回地图", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.waitForTimeout(5000);
  await page.goto("/farm/lychee");
  await scene(page, 2);
  await expect(page.getByRole("heading", { name: "果肉取汁" })).toBeVisible();
});
test("desktop composition, keyboard lychee and non-overflow at reference size", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await skipTo(page, "lychee", 1);
  await shot(page, "lychee-desktop");
  await page.getByRole("button", { name: "向外剥开果壳" }).focus();
  await page.keyboard.press("Enter");
  await scene(page, 2);
  await shot(page, "lychee-juice-desktop");
  await page.getByRole("button", { name: "倾倒去核果肉" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "永兴荔枝汁已备好" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
