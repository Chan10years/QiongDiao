import { test, expect, type Page } from "@playwright/test";
import { pandanStory } from "../../components/agriculture/pandan-story";
import { pandanFlow, type PandanPart } from "../../src/domain/agriculture/pandan-flow";
async function runChapter(page: Page, part: PandanPart, index: number) {
  const scene = pandanStory[part][index],
    stage = page.getByTestId("pandan-stage");
  await expect(stage).toHaveAttribute("data-part", part);
  await expect(stage).toHaveAttribute("data-step", scene.kind);
  if (scene.lead) await page.clock.runFor(scene.lead + 50);
  const repeats = scene.kind === "harvest" ? 3 : 1;
  for (let repeat = 0; repeat < repeats; repeat++) {
    if (scene.gesture !== "film") {
      const b = page.getByRole("button", { name: scene.action, exact: true });
      await expect(b).toHaveAttribute("aria-disabled", "false");
      await b.focus();
      for (let i = 0; i < (scene.gesture === "rub" ? 8 : 1); i++)
        await page.keyboard.press(scene.gesture === "rub" ? "ArrowRight" : "Enter");
    }
    await page.clock.runFor(scene.duration);
    // Saving uses real network time; keep advancing the virtual clock for the leaf curtain
    // only after the server response, rather than freezing its queued transition timer.
    await expect
      .poll(
        async () => {
          await page.clock.runFor(120);
          if (!(await stage.count())) return true;
          if (scene.kind === "harvest" && repeat < 2)
            return (
              (await stage.getAttribute("data-picked")) === String(repeat + 1) &&
              (await stage.getAttribute("data-ready")) === "true"
            );
          return (
            (await stage.getAttribute("data-step")) !== scene.kind ||
            (await stage.getAttribute("data-part")) !== part
          );
        },
        { timeout: 20000, intervals: [100, 200, 300] },
      )
      .toBe(true);
  }
}
for (const first of ["pandan", "coconut"] as const)
  test(
    "complete eleven chapters with " + first + " first; retain saved progress and unlocks",
    async ({ page }) => {
      test.setTimeout(150000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/farm/pandan");
      await expect(page.getByRole("button", { name: /斑斓原汁/ })).toBeVisible();
      await page.clock.install();
      await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100));
      await expect(page.getByRole("button", { name: /开始调配/ })).toHaveCount(0);
      const names = { pandan: "斑斓原汁", coconut: "新鲜椰奶" },
        second = first === "pandan" ? "coconut" : "pandan";
      await page.getByRole("button", { name: new RegExp(names[first]) }).click();
      for (let i = 0; i < 4; i++) await runChapter(page, first, i);
      await expect(
        page.getByRole("button", { name: new RegExp(names[first] + ".*已经备好") }),
      ).toBeDisabled();
      await expect(page.getByRole("button", { name: /开始调配/ })).toHaveCount(0);
      await page.getByRole("button", { name: new RegExp(names[second]) }).click();
      await runChapter(page, second, 0);
      await expect(page.getByTestId("pandan-stage")).toHaveAttribute(
        "data-step",
        pandanStory[second][1].kind,
      );
      await page.reload();
      await page.getByRole("button", { name: new RegExp(names[second] + ".*继续第 2 幕") }).click();
      for (let i = 1; i < 4; i++) await runChapter(page, second, i);
      await page.getByRole("button", { name: /开始调配/ }).click();
      for (let i = 0; i < 3; i++) await runChapter(page, "blend", i);
      await expect(page.getByRole("heading", { name: "斑斓椰奶已备好" })).toBeVisible();
      const id = await page.evaluate(() => sessionStorage.getItem("hainan:experience:session"));
      const saved = (
        await (await page.request.post("/api/virtual/experiences", { data: { id } })).json()
      ).data;
      expect(saved.pandan).toEqual({
        version: 1,
        pandan: pandanFlow.pandan.length,
        coconut: pandanFlow.coconut.length,
        blend: pandanFlow.blend.length,
      });
      expect(saved.liquidIds).toEqual(
        expect.arrayContaining(["hainan-pandan-liquid", "hainan-coconut-milk"]),
      );
      await page.reload();
      await expect(page.getByRole("heading", { name: "斑斓椰奶已备好" })).toBeVisible();
      expect(errors).toEqual([]);
    },
  );
test("pause film, resume a partly saved chapter, recover from checkpoint save failure", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/farm/pandan");
  await page.getByRole("button", { name: /新鲜椰奶/ }).click();
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 100));
  const obj = page.getByRole("button", { name: "打开老椰子", exact: true });
  await obj.focus();
  await page.keyboard.press("Enter");
  await page.clock.runFor(1000);
  await page.getByRole("button", { name: "暂停播放" }).click();
  const time = await page.getByTestId("pandan-stage").getAttribute("data-elapsed");
  await page.clock.runFor(2000);
  expect(await page.getByTestId("pandan-stage").getAttribute("data-elapsed")).toBe(time);
  await page.getByRole("button", { name: "继续播放" }).click();
  let failed = false;
  await page.route("**/api/virtual/experiences", async (route) => {
    const b = route.request().postDataJSON();
    if (b.step === 1 && b.pandanPart === "coconut" && !failed) {
      failed = true;
      await route.fulfill({ status: 503, json: { error: { message: "保存暂时失败" } } });
    } else await route.continue();
  });
  await page.clock.runFor(9000);
  await expect(page.locator(".pandan-save-error")).toContainText("保存暂时失败");
  await page.getByRole("button", { name: "重试保存进度" }).click();
  await expect(page.getByTestId("pandan-stage")).toHaveAttribute("data-step", "flesh");
  await page.reload();
  await expect(page.getByRole("button", { name: /新鲜椰奶.*继续第 2 幕/ })).toBeVisible();
});

test("ingredient choices and return use the same leaf canopy as the tea series", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/farm/pandan");
  await page.getByRole("button", { name: /斑斓原汁/ }).click();
  const canopy = page.getByTestId("circle-transition");
  await expect(canopy).toHaveAttribute("data-phase", "closing");
  await expect(page.getByTestId("pandan-stage")).toHaveAttribute("data-step", "harvest");
  await expect(canopy).toBeHidden();
  await page.getByRole("button", { name: "返回原料选择" }).click();
  await expect(canopy).toHaveAttribute("data-phase", "closing");
  await expect(page.getByRole("button", { name: /斑斓原汁/ })).toBeVisible();
  await expect(canopy).toBeHidden();
});
