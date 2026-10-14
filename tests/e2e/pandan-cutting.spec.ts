import { test, expect } from "@playwright/test";
test("washing is tactile; scissors actually close and make short leaf pieces in the continuous preparation film", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/farm/pandan");
  await page.getByRole("button", { name: /斑斓原汁/ }).waitFor();
  const id = await page.evaluate(() => sessionStorage.getItem("hainan:experience:session"));
  await page.request.post("/api/virtual/experiences", {
    data: { id, pandanPart: "pandan", step: 0 },
  });
  await page.reload();
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100));
  await page.getByRole("button", { name: /斑斓原汁/ }).click();
  await page.clock.runFor(3050);
  const b = page.getByRole("button", { name: "揉洗斑斓叶", exact: true });
  await b.focus();
  for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowRight");
  const stage = page.getByTestId("pandan-stage");
  await page.clock.runFor(3900);
  const scissors = stage.locator('[data-layer="film-scissors"]');
  await expect(scissors).toBeVisible();
  const opened = await scissors.locator(":scope > g").first().getAttribute("transform");
  await page.clock.runFor(170);
  expect(await scissors.locator(":scope > g").first().getAttribute("transform")).not.toBe(opened);
  const pieces = stage.locator('[data-layer="film-cut-piece"]');
  await expect(pieces).toHaveCount(1);
  await page.clock.runFor(400);
  await expect(pieces).toHaveCount(2);
  await expect(stage.locator('circle[stroke="white"]')).toHaveCount(0);
  await page.clock.runFor(10200);
  await expect(stage).toHaveAttribute("data-step", "mill");
});

test("picking adds exactly one complete leaf per drop; the basket stays bamboo beside a separate wash basin", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/farm/pandan");
  await page.getByRole("button", { name: /斑斓原汁/ }).click();
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100));
  const stage = page.getByTestId("pandan-stage"),
    leaves = stage.locator('[data-layer="film-whole-leaves"]');
  await expect(leaves).toHaveAttribute("data-count", "0");
  for (let i = 0; i < 3; i++) {
    await page.getByRole("button", { name: "采下斑斓叶", exact: true }).focus();
    await page.keyboard.press("Enter");
    await page.clock.runFor(500);
    await expect(leaves).toHaveAttribute("data-count", String(i));
    await page.clock.runFor(750);
    await expect(leaves).toHaveAttribute("data-count", String(i + 1));
    await page.clock.runFor(700);
    if (i < 2) {
      await page.clock.runFor(2500);
      await expect(leaves).toHaveAttribute("data-count", String(i + 1));
    }
  }
  await expect(stage).toHaveAttribute("data-step", "wash");
  await page.clock.runFor(3100);
  await expect(stage.locator('[data-material="bamboo"]')).toHaveCount(1);
  await expect(stage.locator('[data-material="ceramic"]')).toHaveCount(1);
  const basin = stage.locator('[data-material="ceramic"]');
  await expect(basin.locator('[data-layer="film-whole-leaves"]')).toHaveAttribute(
    "data-count",
    "3",
  );
  const intact = await basin.locator("[data-leaf] > path:first-child").evaluateAll((nodes) =>
    nodes.every((node) => {
      const path = node as SVGPathElement,
        well = path.closest("g[clip-path]") as SVGGraphicsElement;
      for (let i = 0; i <= 30; i++) {
        const p = path.getPointAtLength((path.getTotalLength() * i) / 30);
        const point = new DOMPoint(p.x, p.y)
          .matrixTransform(path.getCTM()!)
          .matrixTransform(well.getCTM()!.inverse());
        if ((point.x / 164) ** 2 + (point.y / 60) ** 2 > 1.01) return false;
      }
      return true;
    }),
  );
  expect(intact).toBe(true);
});
