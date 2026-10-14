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
async function processCoffeeHarvest(page: Page, keyboard = false) {
  const harvest = page.getByTestId("coffee-harvest");
  await expect(harvest).toHaveAttribute("data-harvest-phase", "sort");
  await expect(harvest).toHaveAttribute("data-arriving", "false");
  await expect(page.getByRole("button", { name: /^红熟果/ })).toHaveCount(1);
  await expect(page.locator(".coffee-fruit-camera")).toHaveCount(0);
  await shot(page, "coffee-sort-manual");
  const fruit = page.getByRole("button", { name: "红熟果1", exact: true });
  if (keyboard) {
    await fruit.focus();
    await page.keyboard.press("Enter");
  } else await fruit.click();
  await expect(harvest).toHaveAttribute("data-sorted", "1");
  // Reduced motion can settle before the browser round-trip; assert its final state below.
  if (!(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)))
    await expect(harvest).toHaveAttribute("data-selection-moving", "true");
  await expect(harvest).toHaveAttribute("data-harvest-phase", "peel");
  await expect(harvest).toHaveAttribute("data-selection-moving", "false");
  await expect(harvest).toHaveAttribute("data-peeled", "0");
  await expect(harvest).toHaveAttribute("data-peel-step", "open");
  await shot(page, "coffee-fruit-on-mat");
  const skin = page.getByRole("button", { name: "拨开果皮1", exact: true });
  if (keyboard) {
    await skin.focus();
    await page.keyboard.press("Enter");
  } else {
    await drag(page, [430, 1208], [485, 1208], false);
    await skin.dispatchEvent("pointercancel", { pointerId: 1 });
    await page.mouse.up();
    await expect(harvest).toHaveAttribute("data-peel-step", "open");
    await expect(harvest).toHaveAttribute("data-peeled", "0");
    await drag(page, [430, 1208], [540, 1208]);
  }
  await expect(harvest).toHaveAttribute("data-peel-step", "deposit");
  await shot(page, "coffee-fruit-opened");
  await expect(page.locator('[data-layer="coffee-peels-basket"]')).toHaveAttribute(
    "data-peels",
    "2",
  );
  // Waiting after the manual peel must not start the rest before the seeds enter the basin.
  await page.waitForTimeout(500);
  await expect(harvest).toHaveAttribute("data-peeled", "0");
  const seed = page.getByRole("button", { name: "放入剥好的种子1", exact: true });
  if (keyboard) {
    await seed.focus();
    await page.keyboard.press("Enter");
  } else {
    await drag(page, [430, 1232], [430, 1060]);
    await expect(harvest).toHaveAttribute("data-peeled", "0");
    await page.waitForTimeout(400);
    await drag(page, [430, 1232], [650, 1265]);
  }
  await expect(harvest).toHaveAttribute("data-peeled", "1");
  await expect(harvest).toHaveAttribute("data-peel-step", "auto");
  await expect(page.getByRole("button", { name: "拨开果皮2", exact: true })).toHaveCount(0);
  await shot(page, "coffee-remaining-fruit-animation");
  await expect(harvest).toHaveAttribute("data-peeled", "3", { timeout: 10000 });
  await expect(page.locator('[data-layer="coffee-peels-basket"]')).toHaveAttribute(
    "data-peels",
    "6",
  );
  await shot(page, "coffee-peels-collected");
  for (const [phase, label] of [
    ["wash", "搓洗咖啡豆"],
    ["dry", "摊晒木耙"],
    ["hull", "脱壳木辊"],
  ]) {
    await expect(harvest).toHaveAttribute("data-harvest-phase", phase);
    await shot(page, `coffee-${phase}-manual`);
    await page.waitForTimeout(700);
    await expect(harvest).toHaveAttribute("data-work-progress", "0.000");
    const slider = page.getByRole("slider", { name: label });
    const vertical = phase === "hull";
    await expect(slider).toHaveAttribute("aria-orientation", vertical ? "vertical" : "horizontal");
    if (keyboard) {
      await slider.focus();
      for (let i = 0; i < 8; i++)
        await page.keyboard.press(
          vertical ? (i % 2 ? "ArrowUp" : "ArrowDown") : i % 2 ? "ArrowLeft" : "ArrowRight",
        );
    } else {
      const start = await coords(page, 430, 1250);
      const left = await coords(page, vertical ? 430 : 300, vertical ? 1195 : 1250);
      const right = await coords(page, vertical ? 430 : 560, vertical ? 1325 : 1250);
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      await page.waitForTimeout(400);
      await expect(harvest).toHaveAttribute("data-work-progress", "0.000");
      if (vertical) {
        const side = await coords(page, 560, 1250);
        await page.mouse.move(side.x, side.y, { steps: 8 });
        await expect(harvest).toHaveAttribute("data-work-progress", "0.000");
      }
      for (let i = 0; i < 6; i++) {
        const target = i % 2 ? left : right;
        await page.mouse.move(target.x, target.y, { steps: 8 });
        if (i === 2) await shot(page, `coffee-${phase}-working`);
      }
      await page.mouse.up();
    }
    await expect(harvest).toHaveAttribute("data-changing", "true");
    await expect(slider).toHaveCSS(
      "animation-name",
      (await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches))
        ? "none"
        : "coffee-tool-leave",
    );
  }
  await expect(harvest).toHaveAttribute("data-harvest-phase", "ready");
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
  await drag(page, [298, 1004], [650, 820]);
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-accepted", "false");
  await drag(page, [650, 820], [645, 1308]);
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-accepted", "true");
  if (process.env.ORIGIN_QA_DIR) {
    await page.waitForTimeout(720);
    await page.screenshot({
      path: `${process.env.ORIGIN_QA_DIR}/coffee-picked-in-basket.png`,
      fullPage: true,
      style: "nextjs-portal{visibility:hidden}",
    });
  }
  await processCoffeeHarvest(page);
  await scene(page, 1);
  await shot(page, "coffee-2");
  await page.reload();
  await scene(page, 1);
  await drag(page, [220, 1310], [280, 1050]);
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-accepted", "false");
  await drag(page, [220, 1310], [590, 930]);
  const processing = page.getByTestId("coffee-processing");
  await expect(processing).toHaveAttribute("data-coffee-phase", "roasting");
  await expect(page.getByTestId("coffee-roast-window")).toBeVisible();
  await shot(page, "coffee-roasting");
  await expect(processing).toHaveAttribute("data-coffee-phase", "unload-roaster", {
    timeout: 12000,
  });
  await page.waitForTimeout(800);
  await expect(processing).toHaveAttribute("data-coffee-phase", "unload-roaster");
  await drag(page, [651, 1127], [500, 900]);
  await expect(processing).toHaveAttribute("data-coffee-phase", "unload-roaster");
  await drag(page, [651, 1127], [220, 1310]);
  await expect(processing).toHaveAttribute("data-coffee-phase", "cooling");
  await expect(page.getByTestId("coffee-roast-window")).toHaveAttribute(
    "data-beans-remaining",
    "0",
  );
  await expect(page.locator('[data-layer="coffee-roaster-body"]')).toHaveCSS(
    "animation-name",
    "coffee-machine-leave",
  );
  await shot(page, "coffee-empty-roaster");
  await expect(processing).toHaveAttribute("data-coffee-phase", "load-grinder", { timeout: 15000 });
  await shot(page, "coffee-grinder-load");
  // Roasting cannot skip the two manual grinding interactions.
  await scene(page, 1);
  await drag(page, [220, 1310], [280, 1050]);
  await expect(processing).toHaveAttribute("data-coffee-phase", "load-grinder");
  await drag(page, [220, 1310], [580, 985]);
  await expect(processing).toHaveAttribute("data-coffee-phase", "grinding");
  const mound = page.getByTestId("coffee-grounds-mound");
  await expect(mound).toHaveAttribute("data-particles", "0");
  await expect(processing.locator('image[href$="coffee-grounds.webp"]')).toHaveCount(0);
  const handleStart = await coords(page, 519, 969);
  const handleRight = await coords(page, 720, 969);
  const handleLeft = await coords(page, 320, 969);
  await page.mouse.move(handleStart.x, handleStart.y);
  await page.mouse.down();
  await page.mouse.move(handleRight.x, handleRight.y, { steps: 10 });
  await page.mouse.up();
  const partialGrind = await processing.getAttribute("data-grind-progress");
  expect(Number(partialGrind)).toBeGreaterThan(0);
  expect(Number(partialGrind)).toBeLessThan(1);
  const smallHeight = Number(await mound.getAttribute("data-height"));
  const smallWidth = Number(await mound.getAttribute("data-width"));
  const smallCount = Number(await mound.getAttribute("data-particles"));
  await shot(page, "coffee-powder-small");
  await page.waitForTimeout(600);
  await expect(processing).toHaveAttribute("data-grind-progress", partialGrind!);
  // Re-grab the moved handle, then oscillate under pointer capture.
  const movedKnob = await coords(page, 669, 986);
  await page.mouse.move(movedKnob.x, movedKnob.y);
  await page.mouse.down();
  for (let i = 0; i < 12; i++) {
    const target = i % 2 ? handleRight : handleLeft;
    await page.mouse.move(target.x, target.y, { steps: 8 });
    if (i === 5) {
      expect(Number(await mound.getAttribute("data-height"))).toBeGreaterThan(smallHeight);
      expect(Number(await mound.getAttribute("data-width"))).toBeGreaterThan(smallWidth);
      expect(Number(await mound.getAttribute("data-particles"))).toBeGreaterThan(smallCount);
      await shot(page, "coffee-powder-growing");
    }
  }
  await page.mouse.up();
  await expect(processing).toHaveAttribute("data-coffee-phase", "grounds");
  await expect(page.getByTestId("coffee-brew-handoff")).toBeVisible();
  await expect(page.locator('[data-layer="coffee-grinder-body"]')).toHaveCSS(
    "animation-name",
    "coffee-machine-leave",
  );
  await expect(page.getByTestId("coffee-brew-bed")).toHaveAttribute("data-grounds", "0.000");
  // The cup empties into the filter before saving can replace the scene.
  await page.waitForTimeout(2000);
  const transferred = Number(await processing.getAttribute("data-handoff-progress"));
  expect(transferred).toBeGreaterThan(0);
  expect(transferred).toBeLessThan(1);
  const machineOffset = await page
    .locator('[data-layer="coffee-grinder-body"]')
    .evaluate((node) => parseFloat(getComputedStyle(node).translate));
  expect(machineOffset).toBeGreaterThan(890);
  expect(Number(await mound.getAttribute("data-particles"))).toBeLessThan(380);
  await scene(page, 1);
  const station = page.locator('[data-layer="coffee-brew-station"]');
  const before = await station.evaluate((node) => {
    const matrix = (node as SVGGraphicsElement).getScreenCTM()!;
    return { a: matrix.a, d: matrix.d, e: matrix.e, f: matrix.f };
  });
  if (process.env.ORIGIN_QA_DIR)
    await page.screenshot({
      path: `${process.env.ORIGIN_QA_DIR}/coffee-powder-handoff.png`,
      fullPage: true,
      style: "nextjs-portal{visibility:hidden}",
    });
  await scene(page, 2);
  const after = await station.evaluate((node) => {
    const matrix = (node as SVGGraphicsElement).getScreenCTM()!;
    return { a: matrix.a, d: matrix.d, e: matrix.e, f: matrix.f };
  });
  expect(after).toEqual(before);
  await expect(page.getByTestId("coffee-brew-bed")).toHaveAttribute("data-grounds", "1.000");
  await shot(page, "coffee-3");
  await drag(page, [625, 1180], [514, 931], false);
  await page.waitForTimeout(500);
  await page.mouse.up();
  const water = await page.getByTestId("origin-stage").getAttribute("data-water");
  expect(Number(water)).toBeGreaterThan(0);
  expect(Number(water)).toBeLessThan(1);
  const bed = page.getByTestId("coffee-brew-bed");
  const firstWet = Number(await bed.getAttribute("data-wet"));
  expect(firstWet).toBeGreaterThan(0);
  await expect(bed).toHaveAttribute("data-pouring", "false");
  async function streamEndpoint() {
    return page.locator('[data-layer="coffee-filter-stream"]').evaluate((node) => {
      const path = node as SVGPathElement;
      const endpoint = path.getPointAtLength(path.getTotalLength());
      const cup = path.closest('[data-layer="origin-cup"]')!;
      return {
        y: new DOMPoint(endpoint.x, endpoint.y).matrixTransform(path.getScreenCTM()!).y,
        surface: new DOMPoint(300, Number(cup.getAttribute("data-surface-y"))).matrixTransform(
          (cup.parentElement as unknown as SVGGraphicsElement).getScreenCTM()!,
        ).y,
        length: path.getTotalLength(),
      };
    });
  }
  await page.waitForTimeout(200);
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-water", water!);
  await drag(page, [625, 1180], [514, 931], false);
  await page.waitForTimeout(300);
  const low = await streamEndpoint();
  expect(low.y).toBeCloseTo(low.surface, 2);
  await page.waitForTimeout(700);
  const high = await streamEndpoint();
  expect(Number(await bed.getAttribute("data-wet"))).toBeGreaterThan(firstWet);
  await expect(bed).toHaveAttribute("data-pouring", "true");
  expect(high.y).toBeCloseTo(high.surface, 2);
  expect(high.length).toBeLessThan(low.length);
  await shot(page, "coffee-stream-surface");
  await page.waitForTimeout(2300);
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
test("coffee: brewing composition and relocated touch pour stay aligned", async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await skipTo(page, "coffee", 2);
  await shot(page, "coffee-brew-mobile");
  await page.setViewportSize({ width: 1280, height: 1000 });
  await shot(page, "coffee-brew-desktop");
  await page.setViewportSize({ width: 390, height: 844 });
  const cdp = await context.newCDPSession(page);
  const start = await coords(page, 625, 1180);
  const end = await coords(page, 514, 931);
  async function pour() {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [start] });
    for (let i = 1; i <= 12; i++)
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [
          { x: start.x + ((end.x - start.x) * i) / 12, y: start.y + ((end.y - start.y) * i) / 12 },
        ],
      });
  }
  async function stream() {
    return page.locator('[data-layer="coffee-filter-stream"]').evaluate((node) => {
      const path = node as SVGPathElement;
      const endpoint = path.getPointAtLength(path.getTotalLength());
      const cup = path.closest('[data-layer="origin-cup"]')!;
      const parent = cup.parentElement as unknown as SVGGraphicsElement;
      return {
        actual: new DOMPoint(endpoint.x, endpoint.y).matrixTransform(path.getScreenCTM()!).y,
        expected: new DOMPoint(300, Number(cup.getAttribute("data-surface-y"))).matrixTransform(
          parent.getScreenCTM()!,
        ).y,
        length: path.getTotalLength(),
      };
    });
  }
  await pour();
  await expect(page.getByTestId("coffee-brew-bed")).toHaveAttribute("data-pouring", "true");
  await page.waitForTimeout(250);
  const low = await stream();
  expect(low.actual).toBeCloseTo(low.expected, 2);
  await page.waitForTimeout(700);
  const high = await stream();
  expect(high.actual).toBeCloseTo(high.expected, 2);
  expect(high.length).toBeLessThan(low.length);
  await shot(page, "coffee-brew-pouring");
  await cdp.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
  await expect(page.getByTestId("coffee-brew-bed")).toHaveAttribute("data-pouring", "false");
  const water = await page.getByTestId("origin-stage").getAttribute("data-water");
  await page.waitForTimeout(400);
  await expect(page.getByTestId("origin-stage")).toHaveAttribute("data-water", water!);
  await page.getByRole("button", { name: "提壶注水" }).focus();
  await page.keyboard.down("Space");
  await page.waitForTimeout(3200);
  await page.keyboard.up("Space");
  await expect(page.getByRole("heading", { name: "兴隆咖啡液已备好" })).toBeVisible();
  await expect(page.locator('[data-layer="coffee-kettle"]')).toHaveAttribute(
    "transform",
    "translate(625 1270)",
  );
  expect(errors).toEqual([]);
});

test("coffee: touch grinder, cancellation, stationary handle and failed grounds save", async ({
  page,
  context,
}) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await skipTo(page, "coffee", 1);
  const processing = page.getByTestId("coffee-processing");
  const tray = page.getByRole("button", { name: "倾倒生豆" });
  await drag(page, [220, 1310], [590, 930], false);
  await tray.dispatchEvent("pointercancel", { pointerId: 1 });
  await page.mouse.up();
  await expect(processing).toHaveAttribute("data-coffee-phase", "load-roaster");
  await tray.focus();
  await page.keyboard.press("Enter");
  await expect(processing).toHaveAttribute("data-coffee-phase", "unload-roaster");
  await page.getByRole("button", { name: "取出熟豆" }).focus();
  await page.keyboard.press("Enter");
  await expect(processing).toHaveAttribute("data-coffee-phase", "load-grinder");
  const cdp = await context.newCDPSession(page);
  const start = await coords(page, 220, 1310),
    end = await coords(page, 580, 985);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [start] });
  for (let i = 1; i <= 12; i++)
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        { x: start.x + ((end.x - start.x) * i) / 12, y: start.y + ((end.y - start.y) * i) / 12 },
      ],
    });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(processing).toHaveAttribute("data-coffee-phase", "grinding");
  const knob = await coords(page, 519, 969),
    right = await coords(page, 720, 969);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [knob] });
  await page.waitForTimeout(500);
  await expect(processing).toHaveAttribute("data-grind-progress", "0.000");
  await expect(page.getByTestId("coffee-powder-stream")).toHaveCount(0);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [right] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
  const partial = await processing.getAttribute("data-grind-progress");
  expect(Number(partial)).toBeGreaterThan(0);
  await page.waitForTimeout(600);
  await expect(processing).toHaveAttribute("data-grind-progress", partial!);
  await expect(page.getByTestId("coffee-powder-stream")).toHaveCount(0);
  let submissions = 0;
  await page.route("**/api/virtual/experiences", async (route) => {
    const body = route.request().postDataJSON();
    if (body.originId === "coffee" && body.step === 1 && ++submissions === 1) {
      await route.fulfill({ status: 503, json: { error: { message: "咖啡粉保存暂时失败" } } });
    } else await route.continue();
  });
  const crank = page.getByRole("slider", { name: "研磨机摇杆" });
  await crank.focus();
  for (let i = 0; i < 12; i++) await page.keyboard.press(i % 2 ? "ArrowRight" : "ArrowLeft");
  await expect(processing).toHaveAttribute("data-coffee-phase", "grounds");
  await expect(page.locator(".origin-save-error")).toContainText("咖啡粉保存暂时失败");
  await page.waitForTimeout(800);
  expect(submissions).toBe(1);
  await scene(page, 1);
  await page.getByRole("button", { name: "重试保存进度" }).click();
  await scene(page, 2);
  expect(submissions).toBe(2);
});

test("coffee: leaving during roasting cancels completion", async ({ page }) => {
  await skipTo(page, "coffee", 1);
  await page.getByRole("button", { name: "倾倒生豆" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("coffee-processing")).toHaveAttribute(
    "data-coffee-phase",
    "roasting",
  );
  await page.getByRole("button", { name: "返回地图", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.waitForTimeout(8000);
  await page.goto("/farm/coffee");
  await scene(page, 1);
  await expect(page.getByTestId("coffee-processing")).toHaveAttribute(
    "data-coffee-phase",
    "load-roaster",
  );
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
  await processCoffeeHarvest(page, true);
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
  await expect(page.getByRole("button", { name: "取出熟豆" })).toBeVisible();
  await page.getByRole("button", { name: "取出熟豆" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "倒入熟豆" })).toBeVisible();
  await page.getByRole("button", { name: "倒入熟豆" }).focus();
  await page.keyboard.press("Enter");
  const crank = page.getByRole("slider", { name: "研磨机摇杆" });
  await expect(crank).toBeVisible();
  await crank.focus();
  for (let i = 0; i < 12; i++) await page.keyboard.press(i % 2 ? "ArrowLeft" : "ArrowRight");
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
