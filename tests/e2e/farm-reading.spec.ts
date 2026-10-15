import { test, expect, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const journeys = [
  { id: "tea", titles: ["山野的一片叶", "把山野卷成茶团", "一杯茶里的海南日常"] },
  { id: "lychee", titles: ["火山土地上的红果", "剥开清甜之前", "把一季鲜甜留在杯中"] },
  { id: "coffee", titles: ["侨乡园里的红果", "香气从烘焙中醒来", "从农场走到茶桌"] },
];

async function screenshot(page: Page, name: string) {
  if (!process.env.READING_QA_DIR) return;
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.querySelectorAll<HTMLImageElement>(".farm-reading img")].map((img) =>
        img.decode(),
      ),
    );
  });
  await mkdir(process.env.READING_QA_DIR, { recursive: true });
  await page.screenshot({
    path: path.join(process.env.READING_QA_DIR, `${name}.png`),
    fullPage: true,
    style: "nextjs-portal { visibility: hidden; }",
  });
  if (name.endsWith("-1-mobile") || name.endsWith("-desktop")) {
    await page
      .locator(".farm-reading")
      .evaluate((element) => element.scrollIntoView({ behavior: "instant" }));
    await page.screenshot({
      path: path.join(process.env.READING_QA_DIR, `${name}-reading-preview.png`),
      style: "nextjs-portal { visibility: hidden; }",
    });
  }
}

for (const origin of ["tea", "lychee"] as const) {
  test(`${origin}: return animation preserves progress, then a touch tap advances normally`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/farm/${origin}`);
    const stage = page.getByTestId(origin === "tea" ? "tea-stage" : "origin-stage");
    await expect(stage).toHaveAttribute("data-scene", "0");
    const id = await page.evaluate(() => sessionStorage.getItem("hainan:experience:session"));
    expect(
      (
        await page.request.post("/api/virtual/experiences", {
          data: { id, originId: origin, step: 0 },
        })
      ).ok(),
    ).toBe(true);
    await page.reload();
    await expect(stage).toHaveAttribute("data-scene", "1");
    await page.getByRole("link", { name: "了解这一幕" }).tap();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(800);
    await page.getByRole("link", { name: "返回本幕互动" }).tap();
    // A normal-motion return traverses the document instead of jumping immediately.
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(3);
    await expect(stage).toHaveAttribute("data-scene", "1");
    const action = page.getByRole("button", {
      name: origin === "tea" ? "绑扎茶包" : "点击荔枝自动剥壳取核",
    });
    if (origin === "tea") await expect(action).toHaveAttribute("aria-disabled", "false");
    await action.tap();
    await expect(stage).toHaveAttribute("data-scene", "2", { timeout: 15000 });
    await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(3);
    await expect(page.locator("[data-reading-scene]")).toHaveAttribute("data-reading-scene", "2");
  });
}

for (const journey of journeys) {
  test(`${journey.id}: nine-scene reading, bird link, history, completion and restart`, async ({
    page,
    context,
  }) => {
    test.setTimeout(90000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/farm/${journey.id}`);
    await expect(page).toHaveTitle(/从农园到杯中/);
    const stage = page.getByTestId(journey.id === "tea" ? "tea-stage" : "origin-stage");
    const reading = page.getByRole("region", { name: "农事与文化详细讲解" });
    const chapters = page.getByRole("navigation", { name: "讲解章节" });
    await expect(stage).toHaveAttribute("data-scene", "0");

    // A real touch on scenery must scroll; existing journey suites exercise touch on draggable objects.
    const cdp = await context.newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: 28, y: 390 }],
    });
    for (let n = 1; n <= 10; n++) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: 28, y: 390 - n * 22 }],
      });
      await page.waitForTimeout(20);
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));

    for (let index = 0; index < 3; index++) {
      await expect(stage).toHaveAttribute("data-scene", String(index));
      await expect(chapters.getByRole("button")).toHaveCount(index + 1);
      await expect(reading.getByRole("heading", { level: 2 })).toHaveText(journey.titles[index]);
      for (const width of [320, 360, 390]) {
        await page.setViewportSize({ width, height: 844 });
        await page.locator(".tea-speech").evaluate(async (element) => {
          await document.fonts.ready;
          await Promise.all(
            element.getAnimations().map((animation) => animation.finished.catch(() => {})),
          );
        });
        const geometry = await page.locator(".tea-speech").evaluate((element) => {
          const paragraph = element.querySelector("p")!;
          const link = element.querySelector("a")!;
          const frame = element.querySelector("svg")!.getBoundingClientRect();
          const title = element
            .closest(".tea-page")!
            .querySelector(".tea-header > div")!
            .getBoundingClientRect();
          const bird = element
            .closest(".tea-page")!
            .querySelector(".tea-bird")!
            .getBoundingClientRect();
          return {
            lines:
              paragraph.getBoundingClientRect().height /
              parseFloat(getComputedStyle(paragraph).lineHeight),
            titleGap: frame.top + frame.height / 8 - title.bottom,
            birdGap: bird.left - (frame.left + (frame.width * 300) / 330),
            linkWidth: link.scrollWidth,
            linkBoxWidth: link.clientWidth,
          };
        });
        expect(geometry.lines, `${journey.id}/${index} at ${width}px`).toBeLessThanOrEqual(3.05);
        expect(geometry.titleGap).toBeGreaterThanOrEqual(8);
        expect(geometry.birdGap).toBeGreaterThanOrEqual(8);
        expect(geometry.linkWidth).toBeLessThanOrEqual(geometry.linkBoxWidth);
        if (index === 2 && process.env.READING_QA_DIR) {
          await page.screenshot({
            path: path.join(process.env.READING_QA_DIR, `${journey.id}-bubble-${width}.png`),
            clip: { x: 0, y: 0, width, height: 400 },
            style: "nextjs-portal { visibility: hidden; }",
          });
        }
      }
      const frame = (await page.locator(".tea-speech-frame").boundingBox())!;
      const speech = (await page.locator(".tea-speech > p").boundingBox())!;
      // The frame's body starts at y=20 in its 160-unit SVG; text must clear that border.
      expect(speech.y - (frame.y + frame.height / 8)).toBeGreaterThan(3);
      if (index === 2 && process.env.READING_QA_DIR) {
        await page.screenshot({
          path: path.join(process.env.READING_QA_DIR, `${journey.id}-3-scene.png`),
          style: "nextjs-portal { visibility: hidden; }",
        });
      }
      await page.getByRole("link", { name: "了解这一幕" }).click();
      await expect(page.locator("#farm-reading-heading")).toBeFocused();
      await expect
        .poll(() =>
          page.locator("#farm-reading-heading").evaluate((el) => el.getBoundingClientRect().top),
        )
        .toBeLessThan(40);
      await expect(reading.locator(".farm-reading-prose p").first()).toHaveCSS("font-size", "16px");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await screenshot(page, `${journey.id}-${index + 1}-mobile`);
      if (index > 0) {
        await chapters.getByRole("button").first().click();
        await expect(reading.getByRole("heading", { level: 2 })).toHaveText(journey.titles[0]);
        await expect(stage).toHaveAttribute("data-scene", String(index));
      }
      const writes: string[] = [];
      const listener = (request: import("@playwright/test").Request) => {
        if (request.url().includes("/api/virtual/experiences") && request.postDataJSON()?.originId)
          writes.push(request.postData()!);
      };
      page.on("request", listener);
      await page.getByRole("link", { name: "返回本幕互动" }).click();
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(3);
      await expect(stage).toHaveAttribute("data-scene", String(index));
      await page.getByRole("link", { name: "了解这一幕" }).click();
      await expect(reading.getByRole("heading", { level: 2 })).toHaveText(journey.titles[index]);
      expect(writes).toEqual([]);
      page.off("request", listener);
      await page.getByText("文字参考与来源", { exact: true }).click();
      await expect(reading.locator("details a")).toHaveAttribute("href", /^https:\/\//);

      const id = await page.evaluate(() => sessionStorage.getItem("hainan:experience:session"));
      const response = await page.request.post("/api/virtual/experiences", {
        data: { id, originId: journey.id, step: index },
      });
      expect(response.ok()).toBe(true);
      await page.reload();
    }
    await expect(page.getByRole("heading", { name: /已备好/ })).toBeVisible();
    await expect(chapters.getByRole("button")).toHaveCount(3);
    await page.getByRole("button", { name: "小鸟讲解" }).click();
    await page.getByRole("link", { name: "了解这一幕" }).click();
    await expect(reading.getByRole("heading", { level: 2 })).toHaveText(journey.titles[2]);
    await page.getByRole("link", { name: "返回本幕互动" }).click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(3);
    await page.getByRole("button", { name: "重新体验" }).click();
    await expect(stage).toHaveAttribute("data-scene", "0");
    await expect(reading.getByRole("heading", { level: 2 })).toHaveText(journey.titles[0]);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(3);
    await page.setViewportSize({ width: 1280, height: 900 });
    await screenshot(page, `${journey.id}-desktop`);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.getByRole("link", { name: "了解这一幕" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#farm-reading-heading")).toBeFocused();
    await page.getByRole("link", { name: "返回本幕互动" }).focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(3);
    expect(errors).toEqual([]);
  });
}
