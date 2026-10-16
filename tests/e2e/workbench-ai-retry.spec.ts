import { createServer, type Server } from "node:http";
import { randomUUID } from "node:crypto";
import { test, expect, type Page } from "@playwright/test";
import { FLOW_VERSION, type VirtualSession } from "@/src/domain/virtual/model";

// Only the real application's OpenAI-compatible upstream is replaced. All app APIs,
// persistence, validation, version checks and proposal acceptance remain real.
let upstream: Server;
let baseUrl: string;
let mode: "fail" | "recover" | "partial" | "unknown";
let attributeCalls: number;
let proposalCalls: number;
test.beforeAll(async () => {
  upstream = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    const prompt = JSON.parse(body).messages[1].content as string;
    let output: unknown;
    if (prompt.includes("依据：")) {
      proposalCalls++;
      const input = JSON.parse(prompt.split("依据：")[1].split("\n")[0]);
      output = {
        portions: input.materials.map((item: { id: string }) => ({
          materialId: item.id,
          amountMl: 100,
        })),
        reason: "本地测试配比",
        unusedReasons: {},
        unmetGoals: [],
      };
    } else {
      attributeCalls++;
      const input = JSON.parse(prompt.split("输入：")[1].split("\n")[0]);
      output = {
        items:
          mode === "fail"
            ? []
            : input.map((item: { id: string }) => ({
                materialId: item.id,
                color: mode === "unknown" ? null : mode === "partial" ? "#123456" : "#abcdef",
                opacity: mode === "unknown" ? null : mode === "partial" ? 0 : 0.7,
                flavors: ["partial", "unknown"].includes(mode) ? null : ["果香"],
                basis: mode === "unknown" ? "unknown" : "known_category",
              })),
      };
    }
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(output) } }] }));
  });
  await new Promise<void>((resolve) => upstream.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${(upstream.address() as { port: number }).port}/v1`;
});
test.beforeEach(() => {
  mode = "fail";
  attributeCalls = 0;
  proposalCalls = 0;
});
test.afterAll(async () => {
  await new Promise<void>((resolve) => upstream.close(() => resolve()));
});

async function prepare(page: Page, partial = false) {
  await page.addInitScript(
    (url) =>
      sessionStorage.setItem(
        "virtual-ai-config",
        JSON.stringify({
          baseUrl: url,
          apiKey: "local-retry-fixture",
          recipeModel: "fixture",
          visionModel: "fixture",
        }),
      ),
    baseUrl,
  );
  await page.goto("/mix");
  await expect(page.getByRole("heading", { name: "选择调饮材料" })).toBeVisible();
  const id = page.url().split("/").at(-1)!;
  const get = async (): Promise<VirtualSession> =>
    (await (await page.request.get(`/api/virtual/sessions/${id}`)).json()).data;
  let current = await get();
  expect(current.flowVersion).toBe(FLOW_VERSION);
  async function command(action: string, payload: Record<string, unknown> = {}) {
    const response = await page.request.post(`/api/virtual/sessions/${id}/${action}`, {
      data: { requestId: randomUUID(), expectedVersion: current.version, ...payload },
    });
    expect(response.ok(), `${action}: ${await response.text()}`).toBe(true);
    current = (await response.json()).data;
  }
  await command("manual");
  await command("add-drink", { name: "本地测试果汁", liquid: true, alcohol: false, abv: 0 });
  await command("ingredients", {
    snapshotId: current.snapshotId,
    retainedItemIds: current.candidates.map((item) => item.id),
    edits: [],
    answers: [],
  });
  await command("material-selection", {
    recommendationSetId: current.recommendationSetId,
    selectedCatalogIds: [],
  });
  await command("mix-draft", {
    cupId: "straight_300",
    portions: current.draft.portions.map((p) => ({ ...p, amountMl: 70 })),
    preferences: { sweetness: 2, acidity: 4, body: 3 },
  });
  if (partial) {
    mode = "partial";
    await command("estimate-attributes", {
      aiConfig: {
        baseUrl,
        apiKey: "local-retry-fixture",
        recipeModel: "fixture",
        visionModel: "fixture",
      },
    });
    mode = "fail";
  }
  const commands: { action: string; body: Record<string, unknown> }[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().includes(`/api/virtual/sessions/${id}/`))
      commands.push({ action: request.url().split("/").at(-1)!, body: request.postDataJSON() });
  });
  await page.goto(`/mix/${id}`);
  await expect(page.locator(".island-toast")).toContainText("暂未得到可靠的饮品资料");
  await expect(page.getByRole("button", { name: "AI 一键调饮", exact: true })).toBeEnabled();
  return { get, commands };
}
async function editDraft(page: Page) {
  await page.getByRole("button", { name: /高杯/ }).click();
  await page.getByRole("slider", { name: "本地测试果汁用量滑杆" }).fill("123");
}

for (const partial of [false, true]) {
  test(`AI click recovers failed enrichment through real server${partial ? " and preserves partial trusted fields" : ""}`, async ({
    page,
  }) => {
    test.setTimeout(60000);
    const app = await prepare(page, partial);
    const initial = await app.get();
    expect(attributeCalls).toBe(partial ? 3 : 2); // At most one provider schema repair per command.
    await editDraft(page);
    mode = "recover";
    await page.getByRole("button", { name: "AI 一键调饮", exact: true }).click();
    await expect(page.getByRole("heading", { name: "这一杯，会是什么味道？" })).toBeVisible({
      timeout: 20000,
    });
    const accepted = await app.get();
    expect(accepted.result?.source).toBe("ai");
    expect(accepted.proposal?.status).toBe("accepted");
    expect(accepted.result?.totalMl).toBe(100);
    expect(accepted.result?.cup.id).toBe("tall_400");
    expect(app.commands.find((c) => c.action === "mix-draft")!.body).toMatchObject({
      cupId: "tall_400",
      portions: [{ materialId: initial.materials[0].id, amountMl: 123 }],
    });
    expect(accepted.draft.preferences).toEqual({ sweetness: 2, acidity: 4, body: 3 });
    expect(accepted.materials[0].attributes).toMatchObject({
      color: partial ? "#123456" : "#abcdef",
      opacity: partial ? 0 : 0.7,
      flavors: ["果香"],
    });
    expect(app.commands.map((c) => c.action)).toEqual([
      "estimate-attributes",
      "mix-draft",
      "estimate-attributes",
      "mix-proposals",
      "simulations",
    ]);
    const estimates = app.commands.filter((c) => c.action === "estimate-attributes");
    expect(estimates[1].body.requestId).not.toBe(estimates[0].body.requestId);
    expect(estimates[0].body.expectedVersion).toBe(initial.version);
    expect(estimates[1].body.expectedVersion).toBe(initial.version + 1);
    expect(app.commands.find((c) => c.action === "mix-proposals")!.body).toMatchObject({
      expectedVersion: initial.version + 2,
      draftVersion: initial.draft.version + 1,
    });
    expect(proposalCalls).toBe(1);
  });
}

test("repeated enrichment failure and unknown answer preserve manual draft without automatic retries", async ({
  page,
}) => {
  test.setTimeout(60000);
  const app = await prepare(page);
  await editDraft(page);
  await page.getByRole("button", { name: "AI 一键调饮", exact: true }).click();
  await expect(page.locator(".island-toast")).toContainText("补全失败");
  await expect(page.getByRole("button", { name: "AI 一键调饮", exact: true })).toBeEnabled();
  const failed = await app.get();
  expect(failed.draft).toMatchObject({
    cupId: "tall_400",
    portions: [{ materialId: failed.materials[0].id, amountMl: 123 }],
    preferences: { sweetness: 2, acidity: 4, body: 3 },
  });
  expect(attributeCalls).toBe(4);
  expect(proposalCalls).toBe(0);
  // A further ordinary edit/save causes rerenders; it must not repeat enrichment.
  await page.getByRole("slider", { name: "本地测试果汁用量滑杆" }).fill("124");
  await expect(page.locator(".save-status")).toHaveText("已保存");
  expect(attributeCalls).toBe(4);
  expect((await app.get()).draft.portions[0].amountMl).toBe(124);
  await expect(page.getByRole("button", { name: "按配比调饮" })).toBeEnabled();
  mode = "unknown";
  await page.getByRole("button", { name: "AI 一键调饮", exact: true }).click();
  await expect(page.locator(".island-toast")).toContainText("风味资料仍不完整");
  expect(proposalCalls).toBe(0);
  expect((await app.get()).draft.portions[0].amountMl).toBe(124);
  expect(app.commands.filter((c) => c.action === "estimate-attributes")).toHaveLength(3);
  const estimateIds = app.commands
    .filter((c) => c.action === "estimate-attributes")
    .map((c) => c.body.requestId);
  expect(new Set(estimateIds).size).toBe(3);
  await page.getByRole("button", { name: "按配比调饮" }).click();
  await expect(page.getByRole("heading", { name: "这一杯，会是什么味道？" })).toBeVisible({
    timeout: 20000,
  });
  expect((await app.get()).result).toMatchObject({ source: "manual", totalMl: 124 });
});
