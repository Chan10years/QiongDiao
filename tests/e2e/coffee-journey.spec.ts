import { test, expect, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";

async function coords(page: Page, x: number, y: number) {
  return page.getByTestId("origin-stage").evaluate(
    (el, p) => {
      const point = new DOMPoint(p.x, p.y).matrixTransform((el as SVGSVGElement).getScreenCTM()!);
      return { x: point.x, y: point.y };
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
async function scene(page: Page, index: number) {
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-scene", String(index), {
    timeout: 18000,
  });
  await page.getByTestId("origin-stage").evaluate((node) =>
    Promise.all(
      node
        .getAnimations({ subtree: true })
        .filter((animation) => animation.effect?.getComputedTiming().iterations === 1)
        .map((animation) => animation.finished.catch(() => {})),
    ),
  );
}
async function shot(page: Page, name: string, settle = true) {
  if (!process.env.ORIGIN_QA_DIR) return;
  await page.evaluate(async (settle) => {
    await document.fonts.ready;
    await Promise.all(
      [...document.querySelectorAll<SVGImageElement>("svg image")].map(async (el) => {
        const image = new Image();
        image.src = el.href.baseVal;
        await image.decode();
      }),
    );
    if (settle)
      await Promise.all(
        document
          .getAnimations()
          .filter((a) => a.effect?.getComputedTiming().iterations === 1)
          .map((a) => a.finished.catch(() => {})),
      );
  }, settle);
  await mkdir(process.env.ORIGIN_QA_DIR, { recursive: true });
  await page.screenshot({
    path: `${process.env.ORIGIN_QA_DIR}/${name}.png`,
    fullPage: true,
    style: "nextjs-portal{visibility:hidden}",
  });
}
async function skipTo(page: Page, index: number) {
  await page.goto("/farm/coffee");
  await scene(page, 0);
  await expect(page.getByRole("list", { name: "三幕进度" })).toHaveCount(0);
  const id = await page.evaluate(() => sessionStorage.getItem("hainan:experience:session"));
  for (let step = 0; step < index; step++)
    expect(
      (
        await page.request.post("/api/virtual/experiences", {
          data: { id, originId: "coffee", step },
        })
      ).ok(),
    ).toBe(true);
  await page.reload();
  await scene(page, index);
}

test("coffee: touch harvest, wrong drops, continuous setting, interrupted pour and one unlock", async ({
  page,
  context,
}) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/farm/coffee");
  await scene(page, 0);
  const background = await page.locator('[data-layer="coffee-backdrop"]').elementHandle();
  const table = await page.locator('[data-layer="coffee-worktable"]').elementHandle();
  await shot(page, "coffee-harvest");
  await page.getByRole("button", { name: "关闭讲解" }).click();
  await drag(page, [364, 978], [660, 860]);
  await expect(page.getByTestId("coffee-act")).toHaveAttribute("data-accepted", "false");
  const cdp = await context.newCDPSession(page),
    a = await coords(page, 660, 860),
    b = await coords(page, 500, 1390);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [a] });
  for (let i = 1; i <= 12; i++)
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: a.x + ((b.x - a.x) * i) / 12, y: a.y + ((b.y - a.y) * i) / 12 }],
    });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(page.getByTestId("coffee-act")).toHaveAttribute("data-accepted", "true");
  const landed = await page
    .locator(".coffee-fruit-land")
    .locator("..")
    .evaluate((el) => (el as SVGGraphicsElement).transform.baseVal.getItem(0).matrix.e);
  expect(landed).toBeCloseTo(500, 1);
  await expect(page.getByTestId("coffee-act")).toHaveAttribute("data-phase", "0");
  await expect(page.locator(".coffee-processing")).toHaveCount(0);
  await shot(page, "coffee-collected", false);
  await scene(page, 1);
  expect(await background!.evaluate((node) => node.isConnected)).toBe(true);
  expect(await table!.evaluate((node) => node.isConnected)).toBe(true);
  await expect(page.locator('[data-layer="coffee-worktable"]')).toHaveCSS(
    "transform",
    "matrix(1, 0, 0, 1, 0, 0)",
  );
  await shot(page, "coffee-roast");
  await page.reload();
  await scene(page, 1);
  await drag(page, [330, 1340], [280, 1050]);
  await expect(page.getByTestId("coffee-act")).toHaveAttribute("data-accepted", "false");
  const persistentTable = await page.locator('[data-layer="coffee-worktable"]').elementHandle();
  await drag(page, [330, 1340], [650, 725]);
  const released = await page
    .getByTestId("coffee-processing-bean")
    .evaluate((el) => (el as SVGGElement).style.getPropertyValue("--bean-start-x"));
  expect(parseFloat(released)).toBeCloseTo(650, 1);
  await expect(page.getByTestId("coffee-act")).toHaveAttribute("data-phase", "1");
  await shot(page, "coffee-roasting", false);
  await expect(page.locator(".coffee-cooling-tray, .coffee-grinder-entry")).toHaveCount(0);
  await scene(page, 2);
  expect(await persistentTable!.evaluate((node) => node.isConnected)).toBe(true);
  await shot(page, "coffee-pour");
  await drag(page, [585, 1170], [543, 1090], false);
  await expect(page.locator(".coffee-kettle-position")).toHaveClass(/is-held/);
  await page.waitForTimeout(700);
  await shot(page, "coffee-pouring", false);
  await page.mouse.up();
  expect(
    await page
      .locator(".coffee-kettle-position")
      .evaluate((el) =>
        el
          .getAnimations()
          .every(
            (a) =>
              !(a instanceof CSSAnimation) ||
              a.animationName !== "coffee-kettle-enter" ||
              a.playState === "finished",
          ),
      ),
  ).toBe(true);
  const partial = await page.getByTestId("coffee-act").getAttribute("data-water");
  expect(Number(partial)).toBeGreaterThan(0);
  expect(Number(partial)).toBeLessThan(1);
  await page.waitForTimeout(300);
  await expect(page.getByTestId("coffee-act")).toHaveAttribute("data-water", partial!);
  await drag(page, [585, 1170], [543, 1090], false);
  await expect(page.getByTestId("coffee-act")).toHaveAttribute("data-water", "1.000", {
    timeout: 10000,
  });
  await page.mouse.up();
  await expect(page.getByRole("heading", { name: "兴隆咖啡液已备好" })).toBeVisible({
    timeout: 10000,
  });
  await shot(page, "coffee-complete");
  const id = await page.evaluate(() => sessionStorage.getItem("hainan:experience:session"));
  const saved = await (
    await page.request.post("/api/virtual/experiences", { data: { id } })
  ).json();
  expect(saved.data.liquidIds.filter((s: string) => s === "hainan-coffee")).toHaveLength(1);
  await page.reload();
  await expect(page.getByRole("heading", { name: "兴隆咖啡液已备好" })).toBeVisible();
  await page.getByRole("button", { name: "小鸟讲解" }).click();
  await expect(page.getByRole("button", { name: "关闭讲解" })).toBeVisible();
  await page.getByRole("button", { name: "重新体验" }).click();
  await scene(page, 0);
  await page.getByRole("button", { name: "返回地图", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(errors).toEqual([]);
});

test("coffee: save retry once and narrow reduced-motion keyboard completion", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  let submissions = 0;
  await page.route("**/api/virtual/experiences", async (route) => {
    const body = route.request().postDataJSON();
    if (body.originId === "coffee" && body.step === 0 && ++submissions === 1) {
      await route.fulfill({ status: 503, json: { error: { message: "保存暂时失败" } } });
      return;
    }
    await route.continue();
  });
  await page.goto("/farm/coffee");
  await scene(page, 0);
  await shot(page, "coffee-narrow-harvest");
  await page.getByRole("button", { name: "采摘成熟咖啡果" }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("main", { name: "兴隆咖啡液互动体验" }).getByRole("alert"),
  ).toContainText("保存暂时失败");
  await scene(page, 0);
  expect(submissions).toBe(1);
  await page.getByRole("button", { name: "重试保存进度" }).click();
  await scene(page, 1);
  expect(submissions).toBe(2);
  await shot(page, "coffee-narrow-roast");
  await page.getByRole("button", { name: "处理高亮咖啡豆" }).focus();
  await page.keyboard.press("Enter");
  await scene(page, 2);
  await shot(page, "coffee-narrow-pour");
  await page.getByRole("button", { name: "提壶注水" }).focus();
  await page.keyboard.down("Space");
  await expect(page.getByTestId("coffee-act")).toHaveAttribute("data-water", "1.000", {
    timeout: 10000,
  });
  await page.keyboard.up("Space");
  await expect(page.getByRole("heading", { name: "兴隆咖啡液已备好" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await shot(page, "coffee-narrow");
  await page.getByRole("link", { name: "去调饮" }).click();
  await expect(page).toHaveURL(/\/mix\//, { timeout: 15000 });
  await expect(page.getByText("选择调饮材料", { exact: true })).toBeVisible();
});

test("coffee: pointer cancellation and leaving cannot advance the abandoned act", async ({
  page,
}) => {
  test.setTimeout(45000);
  await page.goto("/farm/coffee");
  await scene(page, 0);
  await drag(page, [364, 978], [430, 1380], false);
  await page
    .getByRole("button", { name: "采摘成熟咖啡果" })
    .dispatchEvent("pointercancel", { pointerId: 1 });
  await page.mouse.up();
  await expect(page.getByTestId("coffee-act")).toHaveAttribute("data-accepted", "false");
  await drag(page, [430, 1380], [440, 1380]);
  await expect(page.getByTestId("coffee-act")).toHaveAttribute("data-accepted", "true");
  await page.getByRole("button", { name: "返回地图", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.waitForTimeout(9000);
  await page.goto("/farm/coffee");
  await scene(page, 0);
});

test("coffee: leaving filter stops flow before release and desktop remains centered", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await skipTo(page, 2);
  await shot(page, "coffee-desktop");
  await drag(page, [585, 1170], [543, 1090], false);
  await page.waitForTimeout(500);
  const outside = await coords(page, 750, 950);
  await page.mouse.move(outside.x, outside.y, { steps: 10 });
  const partial = await page.getByTestId("coffee-act").getAttribute("data-water");
  await page.waitForTimeout(350);
  await expect(page.getByTestId("coffee-act")).toHaveAttribute("data-water", partial!);
  await expect(page.locator('[data-layer="coffee-water-stream"]')).toHaveCount(0);
  await page.mouse.up();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
