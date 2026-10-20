import { test, expect } from "@playwright/test";

test("the capture hand-off raises the sheet once and later steps keep the shell still", async ({
  page,
}) => {
  await page.goto("/mix");
  await page.getByRole("button", { name: "拍照加入手边饮料" }).click();
  await expect(page.getByRole("heading", { name: "拍下你的饮品" })).toBeVisible();
  await page.getByRole("button", { name: "手动补充饮品", exact: true }).click();
  await expect(page.getByRole("heading", { name: "是这些饮品吗？" })).toBeVisible();
  await expect(page.locator(".scene-panel")).toHaveCSS("animation-name", "sheet-enter");
  await expect(page.locator(".island-header")).toHaveCSS("animation-name", "header-enter");
  await page.getByRole("button", { name: "没问题，继续" }).click();
  await expect(page.getByRole("heading", { name: "选择调饮材料" })).toBeVisible();
  await expect(page.locator(".scene-panel")).toHaveCSS("animation-name", "none");
  await expect(page.locator(".island-header")).toHaveCSS("animation-name", "none");
});
