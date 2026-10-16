import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import type { VirtualSession } from "@/src/domain/virtual/model";

async function addLiquid(page: Page, name: string) {
  await page.getByRole("button", { name: "补充饮品", exact: true }).last().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("饮品名称").fill(name);
  await dialog.getByRole("button", { name: "是", exact: true }).click();
  await dialog.getByRole("button", { name: "不含酒精", exact: true }).click();
  await dialog.getByRole("button", { name: "保存饮品" }).click();
  await expect(dialog).toBeHidden();
}

// Real production UI and API; fallback mode makes no external model requests.
test("overflowing liquid sliders recover individually before injection and a saved result", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto("/mix");
  await expect(page.getByRole("heading", { name: "选择调饮材料" })).toBeVisible();
  await page.getByRole("button", { name: "手动补充饮品" }).click();
  await addLiquid(page, "容量测试纯净水");
  await addLiquid(page, "容量测试椰奶");
  await page.getByRole("button", { name: "没问题，继续" }).click();
  await page.getByRole("button", { name: "仅使用我的饮品" }).click();
  await expect(page.getByRole("heading", { name: "调一杯，试试看" })).toBeVisible();

  const water = page.getByRole("slider", { name: "容量测试纯净水用量滑杆" });
  const coconut = page.getByRole("slider", { name: "容量测试椰奶用量滑杆" });
  const manual = page.getByRole("button", { name: "按配比调饮" });
  const selectedCup = page.getByRole("button", { name: /直身杯\s*300 ml/ });
  await expect(selectedCup).toHaveAttribute("aria-pressed", "true");
  await water.fill("200");
  await coconut.fill("100");
  await water.fill("250");
  await expect(page.getByText("超出杯容量 50 ml")).toBeVisible();
  await expect(water).toBeEnabled();
  await expect(coconut).toBeEnabled();
  await expect(manual).toBeDisabled();
  await expect(page.getByRole("button", { name: "确认注入容量测试纯净水" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "确认注入容量测试椰奶" })).toBeDisabled();
  await expect(page.locator(".save-status")).toHaveText("已保存");

  const id = page.url().split("/").at(-1)!;
  async function savedSession(): Promise<VirtualSession> {
    const response = await page.request.get(`/api/virtual/sessions/${id}`);
    expect(response.ok()).toBe(true);
    return (await response.json()).data;
  }
  const overflowing = await savedSession();
  expect(overflowing.draft.portions.map((p) => p.amountMl)).toEqual([250, 100]);
  // The backend still rejects capacity violations even if a client bypasses disabled buttons.
  const denied = await page.request.post(`/api/virtual/sessions/${id}/simulations`, {
    data: {
      requestId: randomUUID(),
      expectedVersion: overflowing.version,
      draftVersion: overflowing.draft.version,
    },
  });
  expect(denied.ok()).toBe(false);
  expect((await denied.json()).error.code).toBe("CAPACITY_EXCEEDED");
  expect((await savedSession()).result).toBeNull();

  await water.fill("210");
  await expect(page.getByText("超出杯容量 10 ml")).toBeVisible();
  await expect(coconut).toHaveValue("100");
  await expect(manual).toBeDisabled();
  await water.fill("200");
  await expect(page.getByText(/超出杯容量/)).toHaveCount(0);
  await expect(water).toHaveValue("200");
  await expect(coconut).toHaveValue("100");
  await expect(selectedCup).toHaveAttribute("aria-pressed", "true");
  await expect(manual).toBeEnabled();
  await expect(page.locator(".save-status")).toHaveText("已保存");
  const reduced = await savedSession();
  expect(reduced.draft.cupId).toBe("straight_300");
  expect(reduced.draft.portions.map((p) => p.amountMl)).toEqual([200, 100]);

  await page.getByRole("button", { name: "确认注入容量测试纯净水" }).click();
  await expect(page.getByRole("slider", { name: "容量测试纯净水用量滑杆" })).toBeDisabled();
  // Injection collapses the panel, then selects the next unpoured ingredient.
  const confirmCoconut = page.getByRole("button", { name: "确认注入容量测试椰奶" });
  await expect(confirmCoconut).toBeEnabled({ timeout: 15000 });
  expect((await savedSession()).result).toBeNull();
  await confirmCoconut.click();
  await expect(page.getByRole("heading", { name: "这一杯，会是什么味道？" })).toBeVisible({
    timeout: 15000,
  });
  const completed = await savedSession();
  expect(completed.result?.totalMl).toBe(300);
  expect(completed.result?.cup.id).toBe("straight_300");
  expect(completed.result?.portions.map((p) => p.amountMl)).toEqual([200, 100]);
});
