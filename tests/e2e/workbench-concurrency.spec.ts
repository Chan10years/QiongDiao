import { expect, test, type Page } from "@playwright/test";
import type { VirtualSession } from "@/src/domain/virtual/model";

async function addDrink(page: Page, name: string) {
  await page.getByRole("button", { name: "补充饮品", exact: true }).last().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("饮品名称").fill(name);
  await dialog.getByRole("button", { name: "是", exact: true }).click();
  await dialog.getByRole("button", { name: "不含酒精", exact: true }).click();
  await dialog.getByRole("button", { name: "保存饮品" }).click();
  await expect(dialog).toBeHidden();
}
async function latest(page: Page, id: string): Promise<VirtualSession> {
  const response = await page.request.get(`/api/virtual/sessions/${id}`);
  expect(response.ok()).toBe(true);
  return (await response.json()).data;
}
async function openWorkbench(page: Page) {
  await page.goto("/mix");
  await page.getByRole("button", { name: "手动补充饮品", exact: true }).click();
  await addDrink(page, "并发饮品A");
  await addDrink(page, "并发饮品B");
  await page.getByRole("button", { name: "没问题，继续" }).click();
  await page.getByRole("button", { name: "仅使用我的饮品" }).click();
  await page.getByRole("slider", { name: "并发饮品A用量滑杆" }).fill("50");
  await page.getByRole("slider", { name: "并发饮品B用量滑杆" }).fill("60");
  await expect(page.locator(".save-status")).toHaveText("已保存");
  return page.url().split("/").at(-1)!;
}
async function replaceInSecondTab(page: Page, finish = true) {
  await page.getByRole("button", { name: "调整饮品", exact: true }).click();
  await page.getByRole("button", { name: "手动补充饮品", exact: true }).click();
  await page.getByRole("button", { name: "编辑并发饮品B", exact: true }).click();
  await page.getByRole("button", { name: "先不用这瓶", exact: true }).click();
  await addDrink(page, "并发饮品C");
  await page.getByRole("button", { name: "没问题，继续" }).click();
  if (!finish) return;
  await page.getByRole("button", { name: "仅使用我的饮品" }).click();
  await page.getByRole("slider", { name: "并发饮品C用量滑杆" }).fill("30");
  await expect(page.locator(".save-status")).toHaveText("已保存");
}
async function provokeConflict(page: Page) {
  const failedSave = page.waitForResponse(
    (response) => response.url().endsWith("/mix-draft") && response.status() === 409,
  );
  await page.getByRole("slider", { name: "并发饮品A用量滑杆" }).fill("130");
  expect((await (await failedSave).json()).error.code).toBe("VERSION_CONFLICT");
  await expect(page.getByRole("button", { name: "采用服务器内容", exact: true })).toBeVisible();
  await expect(page.getByRole("slider", { name: "并发饮品A用量滑杆" })).toHaveValue("130");
  await expect(page.getByRole("slider", { name: "并发饮品B用量滑杆" })).toHaveValue("60");
  await expect(page.getByText(/^本地草稿已保留：/)).toBeVisible();
}

for (const choice of ["reapply", "adopt"] as const) {
  test(`two real tabs replace materials and explicitly ${choice} after a backend version conflict`, async ({
    page,
    context,
  }) => {
    test.setTimeout(60000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const id = await openWorkbench(page);
    const second = await context.newPage();
    second.on("pageerror", (error) => errors.push(error.message));
    await second.goto(`/mix/${id}`);
    await replaceInSecondTab(second);
    const before = await latest(second, id);
    expect(before.materials.map((m) => m.name)).toEqual(["并发饮品A", "并发饮品C"]);
    await provokeConflict(page);
    expect(await latest(page, id)).toEqual(before);
    if (process.env.VIRTUAL_QA_DIR)
      await page.screenshot({ path: `${process.env.VIRTUAL_QA_DIR}/conflict-${choice}.png` });
    await page
      .getByRole("button", {
        name: choice === "reapply" ? "将保留的本地编辑重新应用" : "采用服务器内容",
        exact: true,
      })
      .click();
    await expect(page.getByRole("slider", { name: "并发饮品C用量滑杆" })).toHaveValue("30");
    await expect(page.getByRole("slider", { name: "并发饮品A用量滑杆" })).toHaveValue(
      choice === "reapply" ? "130" : "50",
    );
    await expect(page.getByRole("slider", { name: "并发饮品B用量滑杆" })).toHaveCount(0);
    await expect(page.locator(".save-status")).toHaveText("已保存");
    const recovered = await latest(page, id);
    expect(recovered.materials.map((m) => m.id)).toEqual(before.materials.map((m) => m.id));
    expect(recovered.draft.portions.map((p) => p.amountMl)).toEqual([
      choice === "reapply" ? 130 : 50,
      30,
    ]);
    expect(recovered.version).toBe(before.version + (choice === "reapply" ? 1 : 0));
    expect(errors).toEqual([]);
    await second.close();
  });
}

test("a second tab changing state preserves the first draft until server adoption and cannot force confirmation", async ({
  page,
  context,
}) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const id = await openWorkbench(page);
  const second = await context.newPage();
  second.on("pageerror", (error) => errors.push(error.message));
  await second.goto(`/mix/${id}`);
  await replaceInSecondTab(second, false);
  const before = await latest(second, id);
  expect(before.state).toBe("LOCAL_SELECTION");
  expect(before.materials.map((m) => m.name)).toEqual(["并发饮品A", "并发饮品C"]);
  await provokeConflict(page);
  await expect(page.getByRole("button", { name: "将保留的本地编辑重新应用" })).toBeDisabled();
  await expect(page.getByText(/服务器已离开调饮台/)).toBeVisible();
  expect(await latest(page, id)).toEqual(before);
  await page.getByRole("button", { name: "采用服务器内容", exact: true }).click();
  await expect(page.getByRole("heading", { name: "选择调饮材料", exact: true })).toBeVisible();
  expect(await latest(page, id)).toEqual(before);
  expect(errors).toEqual([]);
  await second.close();
});
