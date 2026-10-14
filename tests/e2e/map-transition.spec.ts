import { test, expect } from "@playwright/test";
import path from "node:path";

test("bare map uses Hainan artwork and leaf canopy closes and reopens through navigation", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 393, height: 851 });
  await page.goto("/");
  await expect(page).toHaveTitle(/海南风味/);
  await expect(page.locator(".farm-map > img")).toHaveAttribute(
    "src",
    "/art/agriculture/map-hainan-v3.png",
  );
  await expect(page.locator(".farm-map")).toHaveCSS("border-top-width", "0px");
  await expect(
    page.locator(".farm-map-page .scene-panel, .farm-map-page .island-header"),
  ).toHaveCount(0);
  await page.locator(".farm-map > img").evaluate((img) => (img as HTMLImageElement).decode());
  const screenshot = async (name: string) => {
    if (process.env.VIRTUAL_QA_DIR)
      await page.screenshot({ path: path.join(process.env.VIRTUAL_QA_DIR, name + ".png") });
  };
  await screenshot("bare-map-mobile");
  const mask = page.getByTestId("circle-transition");
  await mask
    .locator("img")
    .evaluateAll((imgs) => Promise.all(imgs.map((img) => (img as HTMLImageElement).decode())));
  await expect(mask.locator(".transition-leaf")).toHaveCount(8);
  await expect(mask.locator(".transition-plant-hanging")).toHaveCount(1);
  await expect(mask.locator(".transition-plant-grass")).toHaveCount(1);
  await expect(mask.locator(".transition-plant-branch")).toHaveCount(2);
  await page.locator(".farm-pin-coffee").click();
  await expect(mask).toBeVisible();
  await expect(mask).toHaveAttribute("data-phase", "closing");
  await page.waitForTimeout(530);
  expect(
    await mask
      .locator(".transition-plant-hanging img")
      .first()
      .evaluate((img) => getComputedStyle(img).transform),
  ).not.toBe("matrix(1, 0, 0, 1, 0, 0)");
  await screenshot("map-leaves-closing");
  await expect(page).toHaveURL(/\/farm\/coffee$/);
  await expect(mask).toBeHidden();
  await expect(page.getByTestId("origin-stage")).toBeVisible();
  await page.getByRole("button", { name: "返回地图", exact: true }).click();
  await expect(mask).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await expect(mask).toBeHidden();
  await page.setViewportSize({ width: 430, height: 932 });
  await screenshot("bare-map-large-phone");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator(".farm-pin-tea").focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/farm\/tea$/);
  await expect(mask).toBeHidden();
  expect(errors).toEqual([]);
});
