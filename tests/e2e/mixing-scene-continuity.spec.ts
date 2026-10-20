import { test } from "@playwright/test";
import assert from "node:assert/strict";

type MotionFrame = {
  time: number;
  scene: string;
  y: number;
  cupY: number;
  panelY: number;
  opacity: string;
  animation: string;
  background: string;
};
declare global {
  interface Window {
    mixingFrames: MotionFrame[];
    recordingMixing: boolean;
  }
}
test("mixing scenes keep cup, table and panel positions continuous in both directions", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/mix");
  await page.getByRole("heading", { name: "选择调饮材料" }).waitFor();
  await page.getByRole("button", { name: "手动补充饮品", exact: true }).click();
  await page.getByRole("button", { name: "补充饮品", exact: true }).last().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("饮品名称").fill("纯净水");
  await dialog.getByRole("button", { name: "是", exact: true }).click();
  await dialog.getByRole("button", { name: "不含酒精", exact: true }).click();
  await dialog.getByRole("button", { name: "保存饮品" }).click();
  await page.getByRole("button", { name: "没问题，继续" }).click();
  await page.waitForTimeout(550);
  await page.evaluate(() => {
    window.mixingFrames = [];
    window.recordingMixing = true;
    const frame = () => {
      if (!window.recordingMixing) return;
      const stage = document.querySelector(".scene-stage");
      const visual = stage?.firstElementChild;
      if (stage && visual)
        window.mixingFrames.push({
          time: performance.now(),
          scene: document.querySelector("h1")!.textContent!,
          y:
            stage.getBoundingClientRect().top +
            parseFloat(getComputedStyle(stage, "::before").top) +
            (getComputedStyle(stage, "::before").transform === "none"
              ? 0
              : new DOMMatrix(getComputedStyle(stage, "::before").transform).f),
          cupY: (() => {
            const m = stage.querySelector<SVGSVGElement>(".mix-glass")!.getScreenCTM()!;
            return m.f + 304 * m.d;
          })(),
          panelY: document.querySelector(".scene-panel")!.getBoundingClientRect().top,
          opacity: getComputedStyle(visual).opacity,
          animation: getComputedStyle(visual).animationName,
          background: getComputedStyle(document.querySelector(".island-background")!)
            .backgroundImage,
        });
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  await page.getByRole("button", { name: "仅使用我的饮品" }).click();
  await page.getByRole("heading", { name: "调一杯，试试看" }).waitFor();
  await page.waitForTimeout(550);
  await page.getByRole("slider", { name: "纯净水用量滑杆" }).fill("100");
  await page.getByRole("button", { name: "按配比调饮", exact: true }).click();
  await page.getByRole("heading", { name: "这一杯，会是什么味道？" }).waitFor({ timeout: 30000 });
  await page.waitForTimeout(550);
  await page.getByRole("button", { name: "返回", exact: true }).click();
  await page.getByRole("heading", { name: "调一杯，试试看" }).waitFor();
  await page.waitForTimeout(550);
  await page.getByRole("button", { name: "返回", exact: true }).click();
  await page.getByRole("heading", { name: "选择调饮材料" }).waitFor();
  await page.waitForTimeout(550);
  const frames = await page.evaluate(() => {
    window.recordingMixing = false;
    return window.mixingFrames;
  });
  const boundaries = frames.flatMap((f, i) =>
    i && f.scene !== frames[i - 1].scene
      ? [
          {
            from: frames[i - 1].scene,
            to: f.scene,
            before: frames[i - 1].y,
            first: f.y,
            settled: frames.slice(i).find((n) => n.time >= f.time + 450)?.y,
            step: Math.abs(f.y - frames[i - 1].y),
            oldCup: frames[i - 1].cupY,
            newCup: f.cupY,
            cupStep: Math.abs(f.cupY - frames[i - 1].cupY),
            panelStep: Math.abs(f.panelY - frames[i - 1].panelY),
          },
        ]
      : [],
  );
  console.log(JSON.stringify({ boundaries }));
  assert.equal(boundaries.length, 4);
  assert.ok(frames.every((f) => f.opacity === "1" && f.animation === "none"));
  assert.equal(new Set(frames.map((f) => f.background)).size, 1);
  for (const b of boundaries)
    assert.ok(b.step < 8 && b.cupStep < 8 && b.panelStep < 8, JSON.stringify(b));
});
