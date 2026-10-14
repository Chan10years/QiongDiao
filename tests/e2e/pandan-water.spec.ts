import { test, expect } from "@playwright/test";
test("automatic ice-water film: real spout, horizontal falling level, rising receiver, lid before motor", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/farm/pandan");
  await page.getByRole("button", { name: /斑斓原汁/ }).waitFor();
  const id = await page.evaluate(() => sessionStorage.getItem("hainan:experience:session"));
  for (let step = 0; step < 3; step++)
    await page.request.post("/api/virtual/experiences", {
      data: { id, pandanPart: "pandan", step },
    });
  await page.reload();
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100));
  await page.getByRole("button", { name: /斑斓原汁/ }).click();
  const stage = page.getByTestId("pandan-stage");
  await expect(stage).toHaveAttribute("data-step", "mill");
  await page.clock.runFor(4250);
  const pitch = stage.locator('[data-layer="film-pitcher"]'),
    initial = Number(await pitch.getAttribute("data-fill"));
  const water = stage.locator('[data-layer="film-jar-water"]'),
    plane = await water.getAttribute("d");
  const spout = await stage.getByTestId("film-pitcher-spout").evaluate((node) => {
    const p = new DOMPoint(-104, -94).matrixTransform((node as SVGGraphicsElement).getScreenCTM()!);
    return { x: p.x, y: p.y };
  });
  const stream = await stage
    .locator('[data-layer="film-stream"] path')
    .first()
    .evaluate((node) => {
      const p = (node as SVGPathElement).getPointAtLength(0);
      const t = new DOMPoint(p.x, p.y).matrixTransform(
        (node as SVGGraphicsElement).getScreenCTM()!,
      );
      return { x: t.x, y: t.y };
    });
  expect(Math.hypot(spout.x - stream.x, spout.y - stream.y)).toBeLessThan(1);
  const surface = await stage.locator('[data-layer="film-pitcher-level"]').evaluate((node) => {
    const p = new DOMPoint(0, Number(node.getAttribute("data-surface"))).matrixTransform(
      (node as SVGGraphicsElement).getScreenCTM()!,
    );
    return p.y;
  });
  const inletY = await stage
    .getByTestId("film-pitcher-spout")
    .evaluate(
      (node) =>
        new DOMPoint(-64, -89).matrixTransform((node as SVGGraphicsElement).getScreenCTM()!).y,
    );
  expect(Math.abs(surface - inletY)).toBeLessThan(0.01);
  await expect(stage.locator('[data-layer="film-pour-channel"]')).toHaveCount(1);
  await page.clock.runFor(1300);
  expect(Number(await pitch.getAttribute("data-fill"))).toBeLessThan(initial - 0.3);
  expect(await water.getAttribute("d")).not.toBe(plane);
  const flat = await stage.locator('[data-layer="film-pitcher-level"]').evaluate((node) => {
    const m = (node as SVGGraphicsElement).getCTM()!;
    return Math.abs(m.b);
  });
  expect(flat).toBeLessThan(0.001);
  await expect(stage.locator('[data-layer="film-jar-lid"]')).toHaveCount(0);
  await page.clock.runFor(1900);
  await expect(stage.locator('[data-layer="film-jar-lid"]')).toHaveCount(1);
  await expect(stage.locator("[data-cue]")).toHaveAttribute("data-cue", "grind");
});
