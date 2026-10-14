import { test, expect, type Page } from "@playwright/test";
import { farmPresets } from "@/src/domain/agriculture/presets";
import { mkdir } from "node:fs/promises";
import path from "node:path";

async function capture(page: Page, name: string) {
  if (new URL(page.url()).pathname.startsWith("/farm/") && !page.url().endsWith("/pandan"))
    await expect(page.getByTestId("origin-stage")).toBeVisible();
  await expect(page.getByTestId("circle-transition")).toBeHidden();
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter(
          (a) => Number(a.effect?.getComputedTiming().endTime) < 3000 && a.playState === "running",
        )
        .map((a) => a.finished.catch(() => {})),
    ),
  );
  await page
    .locator(".farm-art, .farm-map>img")
    .evaluateAll((images) =>
      Promise.all(images.map((image) => (image as HTMLImageElement).decode())),
    );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(
    await page
      .locator("nextjs-portal")
      .evaluateAll((nodes) =>
        nodes.some((node) => node.shadowRoot?.querySelector("[data-nextjs-dialog-overlay]")),
      ),
  ).toBe(false);
  if (process.env.VIRTUAL_QA_DIR) {
    await mkdir(process.env.VIRTUAL_QA_DIR, { recursive: true });
    await page.screenshot({ path: path.join(process.env.VIRTUAL_QA_DIR, `${name}.png`) });
  }
}

// Direct object gestures and interruptions are covered in origin-journey.spec.ts.

test("map hotspot navigation preserves the most recently visited farm", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`${message.text()} ${message.location().url}`);
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await expect(page).toHaveTitle(/从农园到杯中/);
  const choices = page.getByRole("navigation", { name: "选择农园" });
  await expect(choices.getByRole("link")).toHaveCount(4);
  for (const link of await choices.getByRole("link").all()) {
    const box = await link.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
  }
  await choices.getByRole("link", { name: /兴隆/ }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/farm\/coffee$/, { timeout: 15000 });
  await expect(page.getByTestId("origin-stage")).toBeVisible();
  await page.getByRole("button", { name: "返回地图", exact: true }).click();
  await expect(choices.locator('[data-recent="true"]')).toHaveAttribute("aria-label", /兴隆/);
  await page.reload();
  await expect(choices.locator('[data-recent="true"]')).toHaveAttribute("aria-label", /最近浏览/);
  await capture(page, "agriculture-map-recent-mobile");
  await page.setViewportSize({ width: 430, height: 932 });
  await capture(page, "agriculture-map-recent-large-phone");
  await page.evaluate(() => sessionStorage.setItem("farm:v1:recent", "invalid"));
  await page.reload();
  await expect(choices.getByRole("link")).toHaveCount(4);
  await expect(choices.locator('[data-recent="true"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("pandan opens the two-base choice and two-category blackboard scrolls internally", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const board = page.getByRole("complementary", { name: "风味菜单" });
  await expect(board).toHaveAttribute("data-open", "false");
  await expect(board.locator(".map-menu-tabs button")).toHaveCount(2);
  await board.getByRole("button", { name: "已解锁" }).click();
  await expect(board).toHaveAttribute("data-open", "true");
  await expect(board.locator(".map-collection-heading")).toContainText("0 / 4");
  await expect(board.locator('[data-unlocked="false"]')).toHaveCount(4);
  await capture(page, "map-menu-unlocked");
  await board.getByRole("button", { name: "收起菜单黑板" }).click();
  await expect(board).toHaveAttribute("data-open", "false");
  await page.locator(".farm-pin-pandan").tap();
  await expect(page).toHaveURL(/\/$/);
  await page.locator(".farm-pin-pandan .farm-preview-card").tap();
  await expect(page.getByRole("button", { name: /斑斓原汁/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /新鲜椰奶/ })).toBeVisible();
  await page.goto("/");
  const id = await page.evaluate(() => sessionStorage.getItem("hainan:experience:session"));
  for (const originId of ["coffee", "tea", "lychee"])
    for (let step = 0; step < farmPresets.find((p) => p.id === originId)!.steps.length; step++)
      expect(
        (await request.post("/api/virtual/experiences", { data: { id, originId, step } })).ok(),
      ).toBe(true);
  await page.reload();
  await page.setViewportSize({ width: 320, height: 640 });
  await page.getByRole("button", { name: "已解锁" }).click();
  await expect(board.locator(".map-collection-heading")).toContainText("3 / 4");
  await expect(board.locator('[data-unlocked="true"]')).toHaveCount(3);
  expect(
    await page.locator(".map-menu-scroll").evaluate((el) => el.scrollHeight > el.clientHeight),
  ).toBe(true);
  await page.locator(".map-menu-scroll").evaluate((el) => (el.scrollTop = el.scrollHeight));
  await capture(page, "map-menu-narrow");
});
