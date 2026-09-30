import { test, expect } from "@playwright/test";
test("solid manual entries are blocked and can be replaced by an actual liquid product", async ({
  page,
}) => {
  await page.goto("/mix");
  await page.getByRole("button", { name: "手动补充饮品" }).click();
  await page.getByRole("button", { name: "补充饮品", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("饮品名称").fill("红豆");
  await dialog.getByRole("button", { name: "不是", exact: true }).click();
  await dialog.getByRole("button", { name: "不含酒精", exact: true }).click();
  await expect(dialog.getByRole("button", { name: "保存饮品" })).toBeDisabled();
  await expect(dialog.getByText(/只接收可饮用液体/)).toBeVisible();
  await dialog.getByLabel("饮品名称").fill("手边的红豆饮料");
  await dialog.getByRole("button", { name: "是", exact: true }).click();
  await dialog.getByRole("button", { name: "保存饮品" }).click();
  await expect(page.locator(".confirm-row")).toContainText("手边的红豆饮料");
});
