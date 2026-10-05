import { test, expect, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
const evidence = process.env.TEA_QA_DIR;
async function shot(page: Page, name: string) {
  if (!evidence) return;
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.querySelectorAll<SVGImageElement>("svg image")].map(async (node) => {
        const image = new Image();
        image.src = node.href.baseVal;
        await image.decode();
      }),
    );
    await Promise.all(
      document
        .getAnimations()
        .filter((animation) => {
          const duration = Number(animation.effect?.getComputedTiming().endTime);
          return duration < 2000 && animation.playState === "running";
        })
        .map((animation) => animation.finished.catch(() => {})),
    );
  });
  await mkdir(evidence, { recursive: true });
  await page.screenshot({
    path: `${evidence}/${name}.png`,
    fullPage: true,
    style: "nextjs-portal { visibility: hidden; }",
  });
}
async function coords(page: Page, x: number, y: number) {
  return page.getByTestId("tea-stage").evaluate(
    (node, point) => {
      const pouring = node.getAttribute("data-scene") === "2";
      const p = new DOMPoint(
        pouring ? point.x * 2.1 - 100 : point.x,
        pouring ? 650 + point.y * 2.1 : point.y,
      ).matrixTransform((node as SVGSVGElement).getScreenCTM()!);
      return { x: p.x, y: p.y };
    },
    { x, y },
  );
}
async function mouseDrag(page: Page, from: [number, number], to: [number, number], release = true) {
  const a = await coords(page, ...from),
    b = await coords(page, ...to);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 12 });
  if (release) await page.mouse.up();
}
test("physical tea interactions, bird, interruption, resume and real unlock", async ({ page }) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/farm/tea");
  await expect(page).toHaveTitle(/从农园到杯中/);
  const stage = page.getByTestId("tea-stage");
  await expect(stage).toHaveAttribute("data-scene", "0");
  await expect(page.locator("#tea-speech")).toContainText("鲜叶采收");
  await expect(page.locator(".tea-page")).toHaveCSS("aspect-ratio", "862 / 1824");
  await expect(page.locator(".tea-page")).toHaveCSS("background-image", /backdrop-reference/);
  await shot(page, "tea-harvest");
  await page.getByRole("button", { name: "关闭讲解" }).click();
  await expect(page.locator(".tea-pickable")).toHaveCount(1);
  await expect(page.locator(".tea-foreground")).toHaveCSS("filter", "blur(7px)");
  expect(
    await page
      .locator('[data-layer="pick-leaf"]')
      .evaluate(
        (leaf) =>
          !!(
            leaf.compareDocumentPosition(document.querySelector('[data-layer="foreground"]')!) &
            Node.DOCUMENT_POSITION_PRECEDING
          ),
      ),
  ).toBe(true);
  const sceneBounds = (await stage.boundingBox())!;
  const basketBounds = (await page.locator('[data-layer="basket-back"] image').boundingBox())!;
  expect(sceneBounds.x + sceneBounds.width - basketBounds.x - basketBounds.width).toBeGreaterThan(
    sceneBounds.width * 0.04,
  );
  await mouseDrag(page, [360, 1060], [650, 850]);
  await expect(stage).toHaveAttribute("data-collected", "0");
  await expect(page.getByRole("button", { name: "茶叶1，已摘下" })).toBeVisible();
  await expect(page.locator("#tea-speech")).toHaveCount(0);
  await mouseDrag(page, [650, 850], [587, 1325]);
  await expect(page.locator(".tea-harvest-tree")).toHaveClass(/is-leaving/);
  await expect(page.locator(".tea-harvest-basket")).toHaveClass(/is-leaving/);
  await expect(page.locator(".tea-wash")).toHaveCount(0);
  await expect(stage).toHaveAttribute("data-scene", "1", { timeout: 8000 });
  await expect(page.locator("#tea-speech")).toContainText("卷团");
  await expect(page.locator('[data-layer="packing-table"]')).toHaveCSS("animation-delay", "0s");
  await expect(
    page.locator('[data-layer="packing-table"] > [data-layer="packing-shrubs"]'),
  ).toHaveCount(1);
  await expect(page.locator('[data-layer="packing-foreground"]')).toHaveCSS(
    "animation-delay",
    "0.7s",
  );
  expect(
    await page
      .locator('[data-layer="packing-rack"]')
      .evaluate(
        (rack) =>
          !!(
            rack.compareDocumentPosition(document.querySelector('[data-layer="packing-shrubs"]')!) &
            Node.DOCUMENT_POSITION_FOLLOWING
          ),
      ),
  ).toBe(true);
  await expect(page.locator('[data-layer="packing-tray"]')).toHaveCSS("animation-delay", "0.5s");
  await expect(page.locator('[data-layer="packing-rack"]')).toHaveCSS("animation-delay", "1.3s");
  // Inspect the delayed frame explicitly: the rack must not peek out before other layers arrive.
  expect(
    await page.locator('[data-layer="packing-rack"]').evaluate((rack) => {
      const animation = rack.getAnimations()[0];
      const previousTime = animation.currentTime;
      animation.pause();
      animation.currentTime = 1250;
      const hidden =
        rack.getBoundingClientRect().top >= rack.closest("svg")!.getBoundingClientRect().bottom;
      animation.currentTime = previousTime;
      animation.play();
      return hidden;
    }),
  ).toBe(true);
  const pack = page.getByRole("button", { name: "绑扎茶包" });
  await expect(pack).toHaveAttribute("aria-disabled", "false");
  await expect(stage).toHaveAttribute("data-packed", "false");
  await shot(page, "tea-packing");
  const tableBefore = await page.locator('[data-layer="packing-table"]').boundingBox();
  await pack.click();
  await expect(stage).toHaveAttribute("data-packed", "true");
  await expect(pack.locator('[data-tea-state="bound"]')).toHaveAttribute("opacity", "1");
  await expect(pack.locator('[data-tea-state="unbound"]')).toHaveAttribute("opacity", "0");
  const transferFrame = await page.locator(".tea-pack-ball-position").evaluate((bundle) => {
    const animation = bundle.getAnimations()[0];
    const previousTime = animation.currentTime;
    animation.pause();
    animation.currentTime = 1700;
    const matrix = new DOMMatrix(getComputedStyle(bundle).transform);
    const frame = {
      x: matrix.e,
      y: matrix.f,
      scale: matrix.a,
      filter: getComputedStyle(bundle).filter,
    };
    animation.currentTime = previousTime;
    animation.play();
    return frame;
  });
  expect(transferFrame.x).toBeCloseTo(431);
  expect(transferFrame.y).toBeCloseTo(912);
  expect(transferFrame.scale).toBeGreaterThan(1);
  expect(transferFrame.filter).toContain("sepia");
  await expect(page.getByText("干燥过程已加速", { exact: true })).toHaveCount(0);
  await expect(stage).toHaveAttribute("data-scene", "2", { timeout: 8000 });
  await expect(page.locator(".tea-page")).toHaveCSS("background-image", /backdrop-reference/);
  await expect(page.locator('[data-layer="packing-table"]')).toBeVisible();
  await expect(page.locator('[data-layer="packing-rack"]')).toHaveCount(0);
  await expect(page.locator('[data-layer="packing-tray"]')).toHaveCount(0);
  expect(await page.locator('[data-layer="packing-table"]').boundingBox()).toEqual(tableBefore);
  expect(
    await page.locator('[data-layer="tea-pour-objects"]').evaluate((scene) => {
      const layers = ["kettle-back", "cup-back", "cup-tea", "cup-front"].map((name) =>
        scene.querySelector(`[data-layer="${name}"]`)!,
      );
      return layers
        .slice(1)
        .every(
          (layer, i) =>
            !!(layers[i].compareDocumentPosition(layer) & Node.DOCUMENT_POSITION_FOLLOWING),
        );
    }),
  ).toBe(true);
  await page.reload();
  await expect(stage).toHaveAttribute("data-scene", "2");
  await page.getByRole("button", { name: "关闭讲解" }).click();
  await page.getByRole("button", { name: "小鸟讲解" }).click();
  await expect(page.locator("#tea-speech")).toContainText("茶桌");
  await mouseDrag(page, [272, 235], [287, 255], false);
  await page.waitForTimeout(800);
  await expect(page.locator('[data-layer="pour-effects"]')).toBeVisible();
  await expect(page.locator(".tea-impact-ring")).toHaveCount(3);
  const firstImpact = Number(
    await page.locator('[data-layer="water-impact"]').getAttribute("data-impact-x"),
  );
  const shiftedSpout = await coords(page, 300, 255);
  await page.mouse.move(shiftedSpout.x, shiftedSpout.y);
  await expect
    .poll(async () =>
      Number(await page.locator('[data-layer="water-impact"]').getAttribute("data-impact-x")),
    )
    .toBeGreaterThan(firstImpact + 10);
  await shot(page, "tea-pour");
  const away = await coords(page, 340, 280);
  await page.mouse.move(away.x, away.y);
  const stopped = await stage.getAttribute("data-water");
  await expect(page.locator('[data-layer="pour-effects"]')).toHaveCount(0);
  const surfaceAtRest = await page.locator('[data-layer="liquid-surface"]').getAttribute("cy");
  await expect(page.locator('[data-layer="cup-tea"]')).toHaveAttribute(
    "transform",
    "translate(178 302) scale(.53)",
  );
  expect(Number(stopped)).toBeGreaterThan(0.1);
  await page.waitForTimeout(350);
  await expect(stage).toHaveAttribute("data-water", stopped!);
  await expect(page.locator('[data-layer="liquid-surface"]')).toHaveAttribute("cy", surfaceAtRest!);
  await page.mouse.up();
  await mouseDrag(page, [272, 235], [287, 255], false);
  // A completion update must retain the physical scene instead of restarting its animations.
  await stage.evaluate((node) => node.setAttribute("data-continuity", "kept"));
  await expect(stage).toHaveAttribute("data-water", "1.000", { timeout: 6000 });
  await page.mouse.up();
  await expect(page.getByRole("heading", { name: "鹧鸪茶汤已备好" })).toBeVisible({
    timeout: 8000,
  });
  await expect(stage).toHaveAttribute("data-continuity", "kept");
  const finishFrame = await page.locator(".tea-finish").evaluate((node) => {
    const animation = node.getAnimations()[0];
    if (!animation) throw new Error("Missing completion entrance animation");
    animation.pause();
    animation.currentTime = 200;
    const opacity = Number(getComputedStyle(node).opacity);
    animation.finish();
    return opacity;
  });
  expect(finishFrame).toBeGreaterThan(0);
  expect(finishFrame).toBeLessThan(1);
  await expect(page.locator('[data-layer="liquid-surface"]')).toHaveAttribute("cy", "246");
  await expect(page.locator('[data-layer="liquid-surface"]')).toHaveAttribute("ry", "9");
  await expect(page.locator('[data-layer="tea-steam"] .tea-vapour')).toHaveCount(3);
  await expect(page.locator('[data-layer="tea-steam"]')).toHaveAttribute("pointer-events", "none");
  await expect(page.getByRole("link", { name: "去调饮" })).toHaveAttribute(
    "href",
    "/mix?preset=tea",
  );
  const id = await page.evaluate(() => sessionStorage.getItem("hainan:experience:session"));
  const result = await page.request.post("/api/virtual/experiences", { data: { id } });
  expect((await result.json()).data.liquidIds).toContain("hainan-tea");
  await page.reload();
  await expect(page.getByRole("heading", { name: "鹧鸪茶汤已备好" })).toBeVisible();
  await shot(page, "tea-complete");
  await page.setViewportSize({ width: 1280, height: 900 });
  await shot(page, "tea-desktop");
  expect(
    await page
      .locator("nextjs-portal")
      .evaluateAll((nodes) =>
        nodes.some((node) => node.shadowRoot?.querySelector("[data-nextjs-dialog-overlay]")),
      ),
  ).toBe(false);
  await page.getByRole("button", { name: "重新体验" }).click();
  const mask = page.getByTestId("circle-transition");
  await expect(mask).toHaveAttribute("data-phase", "closing");
  await expect(stage).toHaveAttribute("data-scene", "2");
  await expect(page.getByRole("heading", { name: "鹧鸪茶汤已备好" })).toBeVisible();
  await expect(stage).toHaveAttribute("data-scene", "0");
  await expect(mask).toBeHidden();
  await expect(page).toHaveURL(/\/farm\/tea$/);
  await expect(page.locator("#tea-speech")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
test("touch picking and keyboard finish work at narrow viewport with reduced motion", async ({
  page,
  context,
}) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/farm/tea");
  await expect(page.getByTestId("tea-stage")).toBeVisible();
  const speech = (await page.locator("#tea-speech").boundingBox())!;
  const leaf = (await page.getByRole("button", { name: "茶叶1，在枝上" }).boundingBox())!;
  expect(speech.y + speech.height).toBeLessThan(leaf.y);
  const cdp = await context.newCDPSession(page);
  const a = await coords(page, 360, 1060),
    b = await coords(page, 587, 1325);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [a] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [b] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(page.getByTestId("tea-stage")).toHaveAttribute("data-collected", "1");
  await expect(page.getByRole("heading", { name: "亲手卷茶" })).toBeVisible({ timeout: 7000 });
  const pack = page.getByRole("button", { name: "绑扎茶包" });
  await expect(pack).toHaveAttribute("aria-disabled", "false");
  await pack.focus();
  await pack.press("Enter");
  await expect(page.getByRole("heading", { name: "提壶冲泡" })).toBeVisible({ timeout: 7000 });
  await page.getByRole("button", { name: "提壶注水" }).focus();
  await page.keyboard.down("Space");
  await page.waitForTimeout(3300);
  await page.keyboard.up("Space");
  await expect(page.getByRole("heading", { name: "鹧鸪茶汤已备好" })).toBeVisible({
    timeout: 7000,
  });
  await expect(page.locator(".tea-finish")).toHaveCSS("animation-name", "none");
  await shot(page, "tea-narrow");
  await page.getByRole("button", { name: "重新体验" }).click();
  await expect(page.getByTestId("circle-transition")).toBeHidden();
  const restartedLeaf = page.getByRole("button", { name: "茶叶1，在枝上" });
  await restartedLeaf.focus();
  await restartedLeaf.press("Enter");
  await expect(page.getByRole("button", { name: "茶叶1，已摘下" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("tea-stage")).toHaveAttribute("data-scene", "1", { timeout: 7000 });
  await expect(pack).toHaveAttribute("aria-disabled", "false");
  const ball = await coords(page, 623, 1190);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [ball] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(page.getByTestId("tea-stage")).toHaveAttribute("data-packed", "true");
});
