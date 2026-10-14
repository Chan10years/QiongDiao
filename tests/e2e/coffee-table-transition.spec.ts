import { test, expect } from "@playwright/test";

for (const reducedMotion of [false, true]) {
  test(`coffee: harvest to worktable ${reducedMotion ? "without motion" : "staged entrance"}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: reducedMotion ? "reduce" : "no-preference" });
    await page.goto("/farm/coffee");
    const stage = page.getByTestId("origin-stage");
    await expect(stage).toHaveAttribute("data-scene", "0");
    const table = page.locator('[data-layer="coffee-worktable"]');
    const tableNode = await table.elementHandle();
    await expect(table).toHaveCSS("visibility", "hidden");
    await page.getByRole("button", { name: "采摘成熟咖啡果" }).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect(stage).toHaveAttribute("data-scene", "1");
    expect(await tableNode!.evaluate((node) => node.isConnected)).toBe(true);
    if (!reducedMotion) {
      const positions = await page.evaluate(() => {
        const selectors = [
          ".coffee-table-entry",
          ".coffee-tray-entry",
          ".coffee-roaster-entry",
          ".coffee-shrubs-entry",
        ];
        return selectors.map((selector) => {
          const node = document.querySelector(selector);
          if (!node) return null;
          const animation = node.getAnimations()[0];
          if (!animation) return null;
          animation.pause();
          const at = (time: number) => {
            animation.currentTime = time;
            return new DOMMatrix(getComputedStyle(node).transform);
          };
          const start = at(0),
            middle = at(325),
            end = at(2000);
          return { start: [start.e, start.f], middle: [middle.e, middle.f], end: [end.e, end.f] };
        });
      });
      expect(positions[0]).not.toBeNull();
      expect(positions[0]!.start[1]).toBe(1300);
      expect(positions[0]!.middle[1]).toBeGreaterThan(0);
      expect(positions[0]!.middle[1]).toBeLessThan(1300);
      expect(positions[1]!.middle[0]).toBe(-950);
      expect(positions[3]!.middle[1]).toBe(1300);
      expect(positions[2]!.start).toEqual([950, 0]);
      expect(positions[2]!.middle).toEqual([950, 0]);
      for (const position of positions) expect(position!.end).toEqual([0, 0]);
    }
    await expect(table).toHaveCSS("visibility", "visible");
    await expect(table).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
    await page.getByRole("button", { name: "处理高亮咖啡豆" }).focus();
    await page.keyboard.press("Enter");
    await expect(stage).toHaveAttribute("data-scene", "2", { timeout: 10000 });
    expect(await tableNode!.evaluate((node) => node.isConnected)).toBe(true);
    await expect(table).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
    expect(
      await table.evaluate(
        (node) =>
          node.getAnimations().filter((animation) => animation.playState === "running").length,
      ),
    ).toBe(0);
  });
}

test("coffee: one highlighted bean centres, processes and lands in the next scene", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto("/farm/coffee");
  const stage = page.getByTestId("origin-stage");
  await expect(stage).toHaveAttribute("data-scene", "0");
  await page.getByRole("button", { name: "采摘成熟咖啡果" }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(stage).toHaveAttribute("data-scene", "1");
  await page
    .locator(".coffee-roaster-entry")
    .evaluate((node) => Promise.all(node.getAnimations().map((animation) => animation.finished)));
  const bean = page.getByRole("button", { name: "处理高亮咖啡豆" });
  await expect(bean).toHaveCount(1);
  await expect(bean.locator("g[filter]")).toHaveCount(1);
  await expect(page.locator('[data-layer="coffee-roaster-shadow"] ellipse')).toHaveCount(0);
  const table = await page.locator('[data-layer="coffee-worktable"]').elementHandle();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollbarWidth)).toBe(
    "none",
  );
  await page.mouse.wheel(0, 400);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await bean.click();
  await expect(page.getByTestId("coffee-act")).toHaveAttribute("data-phase", "1");
  await expect(page.getByTestId("coffee-processing-bean")).toHaveCSS(
    "transform",
    "matrix(5.5, 0, 0, 5.5, 431, 912)",
  );
  await expect(page.locator(".coffee-roaster-exit")).toHaveCSS(
    "transform",
    "matrix(1, 0, 0, 1, 950, 0)",
  );
  await expect(stage).toHaveAttribute("data-scene", "1");
  await expect(page.getByTestId("coffee-act")).toHaveAttribute("data-phase", "2");
  await expect(stage).toHaveAttribute("data-scene", "2", { timeout: 10000 });
  expect(await table!.evaluate((node) => node.isConnected)).toBe(true);
  await expect(page.locator('[data-layer="coffee-brew-station"]')).toHaveCount(1);
  await expect(page.locator('[data-layer="coffee-powder-bed"]')).toBeVisible();
  await expect(page.getByRole("button", { name: "提壶注水" })).toBeVisible();
  expect(errors).toEqual([]);
});
