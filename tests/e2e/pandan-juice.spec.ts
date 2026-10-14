import { test, expect, type Page } from "@playwright/test";
async function prepare(page: Page, step: number) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/farm/pandan");
  await page.getByRole("button", { name: /斑斓原汁/ }).waitFor();
  const id = await page.evaluate(() => sessionStorage.getItem("hainan:experience:session"));
  for (const [part, total] of [
    ["pandan", 7],
    ["coconut", 10],
    ["blend", step],
  ] as const)
    for (let i = 0; i < total; i++)
      await page.request.post("/api/virtual/experiences", {
        data: { id, pandanPart: part, step: i },
      });
  await page.reload();
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100));
  if (!step) await page.getByRole("button", { name: /开始调配/ }).click();
  return page.getByTestId("pandan-stage");
}
async function point(page: Page, x: number, y: number) {
  return page.getByTestId("pandan-stage").evaluate(
    (node, p) => {
      const a = new DOMPoint(p.x, p.y).matrixTransform((node as SVGSVGElement).getScreenCTM()!);
      return { x: a.x, y: a.y };
    },
    { x, y },
  );
}
test("spoon follows mouse sideways without pressing and finishes low heat; fine filter precedes cooling, cover and fridge; only one pitcher", async ({
  page,
}) => {
  test.setTimeout(60000);
  const stage = await prepare(page, 0);
  await page.clock.runFor(7550);
  await expect(stage).toHaveAttribute("data-ready", "true");
  const a = await point(page, 455, 1240);
  await page.mouse.move(a.x, a.y);
  for (let i = 0; i < 14; i++) {
    const b = await point(page, 455 + (i % 2 ? 70 : -70), 1240);
    await page.mouse.move(b.x, b.y, { steps: 3 });
  }
  await page.clock.runFor(3300);
  await expect(stage).toHaveAttribute("data-step", "settle");
  await page.clock.runFor(6000);
  await expect(stage.locator("[data-cue]")).toHaveAttribute("data-cue", "strain");
  await expect(stage.locator('[data-layer="film-pitcher-cover"]')).toHaveCount(0);
  await page.clock.runFor(1500);
  await expect(stage.locator("[data-cue]")).toHaveAttribute("data-cue", "cover");
  await expect(stage.locator('[data-layer="film-pitcher"]')).toHaveCount(1);
  await page.clock.runFor(1400);
  await expect(stage.locator("[data-cue]")).toHaveAttribute("data-cue", "chill");
  await expect(stage.locator('[data-layer="film-pitcher"]')).toHaveCount(1);
});
test("serve actual pitcher into visible left glass, reject wrong drop and return, fill and empty naturally", async ({
  page,
}) => {
  test.setTimeout(60000);
  const stage = await prepare(page, 7);
  await expect(stage).toHaveAttribute("data-step", "serve");
  const start = await point(page, 685, 1230),
    wrong = await point(page, 735, 1100);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(wrong.x, wrong.y, { steps: 5 });
  await page.mouse.up();
  await expect(stage).toHaveAttribute("data-working", "false");
  const target = await point(page, 380, 1270);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(target.x, target.y, { steps: 15 });
  await page.mouse.up();
  await expect(stage).toHaveAttribute("data-working", "true");
  await page.clock.runFor(1700);
  const initial = Number(
      await stage.locator('[data-layer="film-pitcher"]').getAttribute("data-fill"),
    ),
    level = Number(await stage.locator('[data-layer="film-glass-surface"]').getAttribute("cy"));
  await page.clock.runFor(1300);
  expect(
    Number(await stage.locator('[data-layer="film-pitcher"]').getAttribute("data-fill")),
  ).toBeLessThan(initial);
  expect(
    Number(await stage.locator('[data-layer="film-glass-surface"]').getAttribute("cy")),
  ).toBeLessThan(level);
  await page.clock.runFor(2300);
  await expect(page.getByRole("heading", { name: "斑斓椰奶已备好" })).toBeVisible();
});

test("phone touch can grab the milk pitcher handle and pour into the glass", async ({ page }) => {
  test.setTimeout(60000);
  const stage = await prepare(page, 7),
    start = await point(page, 790, 1235),
    target = await point(page, 380, 1270);
  const touch = await page.context().newCDPSession(page);
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ ...start, id: 1 }],
  });
  for (let i = 1; i <= 12; i++)
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        {
          x: start.x + ((target.x - start.x) * i) / 12,
          y: start.y + ((target.y - start.y) * i) / 12,
          id: 1,
        },
      ],
    });
  await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(stage).toHaveAttribute("data-working", "true");
  await page.clock.runFor(5400);
  await expect(page.getByRole("heading", { name: "斑斓椰奶已备好" })).toBeVisible();
});
