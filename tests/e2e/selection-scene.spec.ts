import { test, expect } from "@playwright/test";

test("selection sheet stays open and enters with the tabletop", async ({ page }) => {
  await page.goto("/mix");
  await expect(page.getByRole("heading", { name: "选择调饮材料" })).toBeVisible();
  const stage = page.locator(".scene-stage");
  const glass = page.locator(".mix-glass");
  const timing = await stage.evaluate((node) => {
    const table = getComputedStyle(node, "::before");
    const panel = getComputedStyle(document.querySelector(".scene-panel")!);
    return [table, panel].map((style) => ({
      name: style.animationName,
      duration: style.animationDuration,
      delay: style.animationDelay,
    }));
  });
  expect(timing[0]).toEqual(timing[1]);
  expect(timing[0].name).toBe("tabletop-enter");
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {}))),
  );
  for (const size of [
    { width: 390, height: 844 },
    { width: 320, height: 640 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(size);
    await page.waitForTimeout(550);
    await expect(page.getByRole("button", { name: /收起操作面板|展开操作面板/ })).toHaveCount(0);
    await expect(page.locator(".sheet-grip")).toHaveCount(0);
    await expect(page.locator(".sheet-heading")).toHaveText("调饮材料");
    await expect(glass).toBeVisible();
    await expect(page.getByRole("button", { name: "手动补充饮品" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.getByRole("button", { name: "手动补充饮品" }).click();
  await expect(page.getByRole("button", { name: "收起操作面板" })).toBeVisible();
});
