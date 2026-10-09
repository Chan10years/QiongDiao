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
  await expect(page.locator('.lychee-harvest image[href$="branch-v2.png"]')).toHaveCount(1);
  // The anchor is above the fruit body; drop bounds follow the new visible basket opening.
  await drag(page, [434, 885], [690, 1050]);
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-accepted", "false");
  await expect(page.locator(".lychee-harvest")).toHaveAttribute("data-detached", "true");
  await expect(page.locator(".lychee-drag-guide")).toHaveCount(0);
  const cdp = await context.newCDPSession(page),
    a = await coords(page, 690, 1050),
    // Releasing near the upper-right rim should still collect the fruit.
    b = await coords(page, 690, 1290);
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
    "/art/agriculture/lychee/peel-tray-v4.png",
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
  // One tap starts the entire sequence, with no drag required.
  await page.getByRole("button", { name: "点击荔枝自动剥壳取核" }).click();
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-accepted", "true");
  await expect(page.getByTestId("lychee-auto-peel")).toBeVisible();
  await expect(page.locator(".lychee-auto-fruit")).toHaveCSS(
    "animation-name",
    "lychee-auto-flight",
  );
  await expect(page.locator(".lychee-next-bowl")).toHaveCount(2);
  await expect(page.getByTestId("lychee-peel-scene")).toHaveAttribute("data-exiting", "true");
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
    "none",
  );
  await page.locator('[data-layer="juice-dish-entry"]').evaluate(async (node) => {
    await Promise.all(node.getAnimations().map((animation) => animation.finished));
  });
  await drag(page, [400, 1430], [474, 500], false);
  const raisedFruit = page.getByRole("button", { name: "拖动荔枝果肉到榨汁机" });
  await expect
    .poll(() =>
      raisedFruit.evaluate(
        (node) => (node as SVGGraphicsElement).transform.baseVal.getItem(0).matrix.f,
      ),
    )
    .toBeCloseTo(500, 2);
  await page.mouse.up();
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-accepted", "false");
  await drag(page, [400, 1430], [330, 1300]);
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-accepted", "false");
  await drag(page, [400, 1430], [474, 740]);
  await expect(page.locator(".origin-stream")).toBeVisible();
  await expect(page.locator(".origin-crushing")).toHaveCount(0);
  const liquid = page.locator('[data-layer="origin-liquid"] rect');
  const initialLevel = Number(await liquid.getAttribute("y"));
  await expect
    .poll(async () => Number(await liquid.getAttribute("y")))
    .toBeLessThan(initialLevel - 5);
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
test("pointer cancellation cannot process material and leaving cancels pending completion", async ({
  page,
}) => {
  await skipTo(page, "lychee", 2);
  const bowl = page.getByRole("button", { name: "拖动荔枝果肉到榨汁机" });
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
  await page.getByRole("button", { name: "点击荔枝自动剥壳取核" }).focus();
  await page.keyboard.press("Enter");
  await scene(page, 2);
  await shot(page, "lychee-juice-desktop");
  await page.getByRole("button", { name: "拖动荔枝果肉到榨汁机" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "永兴荔枝汁已备好" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
