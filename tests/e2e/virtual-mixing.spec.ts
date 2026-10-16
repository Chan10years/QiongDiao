import { test, expect, type Page } from "@playwright/test";
import { createServer, type Server } from "node:http";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import type { VirtualSession } from "@/src/domain/virtual/model";
import { farmPresets } from "@/src/domain/agriculture/presets";
let mock: Server;
let mockUrl: string;
let proposalMode: "valid" | "repair-once" | "invalid" = "valid";
let proposalRequests = 0;
test.beforeEach(() => {
  proposalMode = "valid";
  proposalRequests = 0;
});
test.beforeAll(async () => {
  mock = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    const prompt = JSON.parse(body).messages[1].content;
    let output;
    if (Array.isArray(prompt))
      output = {
        items: [
          { name: "照片中的椰奶", category: "mixer", liquid: true, alcohol: false, abv: 0 },
          { name: "荔枝果实", category: "fruit", liquid: false, alcohol: false, abv: 0 },
        ],
      };
    else if (prompt.includes("依据：")) {
      const data = JSON.parse(prompt.split("依据：")[1].split("\n")[0]);
      proposalRequests++;
      output = {
        portions: data.materials.map((m: { id: string }) => ({ materialId: m.id, amountMl: 100 })),
        reason: "固定测试配比",
        unusedReasons: {},
        unmetGoals: [],
      };
      if (proposalMode === "invalid" || (proposalMode === "repair-once" && proposalRequests === 1))
        output = { ...output, reason: null, unusedReasons: null, unmetGoals: null };
    } else {
      const data = JSON.parse(prompt.split("输入：")[1]);
      output = {
        items: data.map((m: { id: string }) => ({
          materialId: m.id,
          color: "#e5d8ae",
          opacity: 0.8,
          flavors: ["柔和"],
          basis: "known_category",
        })),
      };
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(output) } }] }));
  });
  await new Promise<void>((resolve) => mock.listen(0, "127.0.0.1", resolve));
  mockUrl = `http://127.0.0.1:${(mock.address() as { port: number }).port}/v1`;
});
test.afterAll(async () => {
  await new Promise<void>((resolve) => mock.close(() => resolve()));
});
async function begin(page: Page, ai = false) {
  if (ai)
    await page.addInitScript(
      (baseUrl) =>
        sessionStorage.setItem(
          "virtual-ai-config",
          JSON.stringify({
            baseUrl,
            apiKey: "test-only",
            visionModel: "fixture",
            recipeModel: "fixture",
          }),
        ),
      mockUrl,
    );
  await page.goto("/mix");
  await expect(page.getByRole("heading", { name: "选择调饮材料" })).toBeVisible();
}
async function add(page: Page, name: string) {
  await page.getByRole("button", { name: "补充饮品", exact: true }).last().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("饮品名称").fill(name);
  await dialog.getByRole("button", { name: "是", exact: true }).click();
  await dialog.getByRole("button", { name: "不含酒精", exact: true }).click();
  await dialog.getByRole("button", { name: "保存饮品" }).click();
  await expect(dialog).toBeHidden();
}
async function shot(page: Page, name: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (process.env.VIRTUAL_QA_DIR)
    await page.screenshot({ path: `${process.env.VIRTUAL_QA_DIR}/${name}.png` });
}
async function workbench(page: Page) {
  await page.getByRole("button", { name: "没问题，继续" }).click();
  await page.getByRole("button", { name: "仅使用我的饮品" }).click();
  await expect(page.getByRole("heading", { name: "调一杯，试试看" })).toBeVisible();
  await expect(page.locator(".save-status")).toHaveText("已保存");
}

test("manual-only liquids, capacity, refresh and real making guide", async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 360, height: 800 });
  await begin(page);
  await expect(page.locator(".recommendation-card")).toHaveCount(0);
  await page.getByRole("button", { name: "手动补充饮品" }).click();
  await add(page, "纯净水");
  await add(page, "椰奶");
  await workbench(page);
  await page.getByRole("slider", { name: "纯净水用量滑杆" }).fill("200");
  await page.getByRole("slider", { name: "椰奶用量滑杆" }).fill("100");
  await page.getByRole("button", { name: "矮杯 200 ml" }).click();
  await expect(page.getByText("超出杯容量 100 ml")).toBeVisible();
  await page.getByRole("button", { name: "等比例缩减到杯容量" }).click();
  await expect(page.locator(".save-status")).toHaveText("已保存");
  await page.reload();
  await expect(page.getByRole("slider", { name: "纯净水用量滑杆" })).toHaveValue("133");
  await shot(page, "liquid-workbench");
  await page.getByRole("button", { name: "按配比调饮" }).click();
  await expect(page.getByRole("heading", { name: "这一杯，会是什么味道？" })).toBeVisible({
    timeout: 15000,
  });
  await expect(page.getByText(/V[123]|实际尝过/)).toHaveCount(0);
  await page.getByRole("button", { name: "按步骤实际制作" }).click();
  await expect(page.getByRole("button", { name: /材料已备齐/ })).toBeDisabled();
  for (const box of await page.getByRole("checkbox").all()) await box.check();
  await page.getByRole("button", { name: /材料已备齐/ }).click();
  await expect(page.getByRole("heading", { name: "量取并加入纯净水" })).toBeVisible();
  await shot(page, "liquid-making-guide");
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "这一步完成了" }).click();
  await expect(page.getByRole("heading", { name: "这一杯，亲手完成了" })).toBeVisible();
});
test("real upload plus controlled recognition, rejection of solids, confirmation and initial AI ratio", async ({
  page,
}) => {
  test.setTimeout(60000);
  await begin(page, true);
  await page.getByRole("button", { name: "拍照加入手边饮料" }).click();
  await expect(page.getByRole("heading", { name: "拍下你的饮品" })).toBeVisible();
  const buffer = await sharp({
    create: { width: 40, height: 40, channels: 3, background: "#43a791" },
  })
    .png()
    .toBuffer();
  await page
    .getByLabel("选择饮品照片")
    .setInputFiles({ name: "fixture.png", mimeType: "image/png", buffer });
  await expect(page.locator(".confirm-row")).toHaveCount(2);
  await page.getByRole("button", { name: "没问题，继续" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/只接收可饮用液体/)).toBeVisible();
  await expect(dialog.getByRole("button", { name: "保存饮品" })).toBeDisabled();
  await dialog.getByRole("button", { name: "先不用这瓶" }).click();
  await workbench(page);
  await page.getByRole("button", { name: "AI 一键调饮" }).click();
  await expect(page.getByRole("heading", { name: "这一杯，会是什么味道？" })).toBeVisible({
    timeout: 15000,
  });
  await expect(page.locator(".result-portions")).toContainText("100 ml");
  await expect(page.locator(".result-portions")).toContainText("照片中的椰奶");
  await shot(page, "liquid-ai-result");
  const id = page.url().split("/").at(-1);
  const response = await page.request.get(`/api/virtual/sessions/${id}`);
  expect(JSON.stringify((await response.json()).data)).not.toContain("test-only");
});
test("unlocked liquid can be used without photography; direct locked requests fail", async ({
  page,
  request,
}) => {
  await begin(page);
  const id = page.url().split("/").at(-1)!;
  let s: VirtualSession = (await (await request.get(`/api/virtual/sessions/${id}`)).json()).data;
  const denied = await request.post(`/api/virtual/sessions/${id}/material-selection`, {
    data: {
      requestId: randomUUID(),
      expectedVersion: s.version,
      recommendationSetId: s.recommendationSetId,
      selectedCatalogIds: ["hainan-coffee"],
    },
  });
  expect(denied.ok()).toBe(false);
  const steps = farmPresets.find((preset) => preset.id === "coffee")!.steps.length;
  for (let step = 0; step < steps; step++) {
    const res = await request.post("/api/virtual/experiences", {
      data: { id: s.experienceId, originId: "coffee", step },
    });
    expect(res.ok()).toBe(true);
  }
  const beyondFinal = await request.post("/api/virtual/experiences", {
    data: { id: s.experienceId, originId: "coffee", step: steps },
  });
  expect(beyondFinal.status()).toBe(409);
  await page.goto("/mix");
  await expect(page.getByRole("button", { name: /兴隆咖啡液/ })).toBeVisible();
  await page.getByRole("button", { name: /兴隆咖啡液/ }).click();
  await page.getByRole("button", { name: "加入所选并继续" }).click();
  await page.getByRole("slider", { name: "兴隆咖啡液用量滑杆" }).fill("150");
  await page.getByRole("button", { name: "按配比调饮" }).click();
  await expect(page.getByRole("heading", { name: "这一杯，会是什么味道？" })).toBeVisible({
    timeout: 10000,
  });
  await page.reload();
  await expect(page.locator(".result-portions")).toContainText("150 ml");
  const currentId = page.url().split("/").at(-1)!;
  s = (await (await request.get(`/api/virtual/sessions/${currentId}`)).json()).data;
  expect(s.imageId).toBeNull();
  for (const action of ["taste-feedback", "taste-proposals", "accept-taste"])
    expect(
      (
        await request.post(`/api/virtual/sessions/${currentId}/${action}`, {
          data: { requestId: randomUUID(), expectedVersion: s.version },
        })
      ).status(),
    ).toBe(404);
  await page.evaluate(() => sessionStorage.removeItem("hainan:experience:session"));
  await page.goto("/mix");
  await expect(page.locator(".recommendation-card")).toHaveCount(0);
});
test("photo failure leaves manual entry available and capture can return to selection", async ({
  page,
}) => {
  await begin(page);
  await page.getByRole("button", { name: "拍照加入手边饮料" }).click();
  await page.getByRole("button", { name: "返回首页" }).click();
  await expect(page.getByRole("heading", { name: "选择调饮材料" })).toBeVisible();
  await page.getByRole("button", { name: "拍照加入手边饮料" }).click();
  const buffer = await sharp({
    create: { width: 30, height: 30, channels: 3, background: "#cccccc" },
  })
    .png()
    .toBuffer();
  await page
    .getByLabel("选择饮品照片")
    .setInputFiles({ name: "fallback.png", mimeType: "image/png", buffer });
  await expect(page.locator(".island-toast")).toContainText("当前未启用图片识别");
  await page.getByRole("button", { name: "手动补充饮品" }).click();
  await add(page, "手动补充的果汁");
  await workbench(page);
});

for (const mode of ["repair-once", "invalid"] as const) {
  test(`AI proposal ${mode}: real server schema repair and retry preserve the user's draft`, async ({
    page,
  }) => {
    test.setTimeout(60000);
    proposalMode = mode;
    await begin(page, true);
    await page.getByRole("button", { name: "手动补充饮品" }).click();
    await add(page, "测试柠檬水");
    await workbench(page);
    const ai = page.getByRole("button", { name: "AI 一键调饮" });
    await expect(ai).toBeEnabled();
    const id = page.url().split("/").at(-1)!;
    const before = (await (await page.request.get(`/api/virtual/sessions/${id}`)).json()).data;
    await ai.click();
    if (mode === "invalid") {
      await expect(
        page.getByText("AI 返回格式未通过校验，已保留当前配方，请重试。", { exact: true }),
      ).toBeVisible();
      expect(proposalRequests).toBe(2);
      const failed = (await (await page.request.get(`/api/virtual/sessions/${id}`)).json()).data;
      expect(failed).toEqual(before);
      proposalMode = "valid";
      await ai.click();
    }
    await expect(page.getByRole("heading", { name: "这一杯，会是什么味道？" })).toBeVisible({
      timeout: 15000,
    });
    const s = (await (await page.request.get(`/api/virtual/sessions/${id}`)).json()).data;
    expect(s.result.source).toBe("ai");
    expect(s.result.totalMl).toBe(100);
    expect(s.proposal.reason).toBe("固定测试配比");
    expect(proposalRequests).toBe(mode === "invalid" ? 3 : 2);
  });
}
