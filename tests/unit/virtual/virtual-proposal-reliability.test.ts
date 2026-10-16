import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AppEnvironment } from "@/src/config/env";
import { FLOW_VERSION, type VirtualSession } from "@/src/domain/virtual/model";
import { estimateMix } from "@/src/domain/virtual/estimate";
const sdk = vi.hoisted(() => vi.fn());
vi.mock("openai", () => ({
  default: class {
    chat = { completions: { create: sdk } };
  },
}));
import { QwenVirtualProvider } from "@/src/infrastructure/virtual/provider";

const env = {
  AI_MODE: "qwen",
  DASHSCOPE_API_KEY: "secret-key-never-log",
  QWEN_BASE_URL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
  QWEN_RECIPE_MODEL: "qwen3.7-plus",
  QWEN_VISION_MODEL: "qwen3-vl-plus",
} as AppEnvironment;
function session(): VirtualSession {
  const materials = ["private-material-a", "private-material-b"].map((name) => ({
    id: randomUUID(),
    name,
    category: "mixer" as const,
    source: "manual" as const,
    catalogId: null,
    liquid: true,
    alcohol: false,
    abv: 0,
    confirmed: true,
    attributes: {
      color: "#ffffff",
      opacity: 0.5,
      flavors: ["甜"],
      allergens: null,
      provenance: "private-provenance",
      version: 1,
    },
  }));
  return {
    id: randomUUID(),
    flowVersion: FLOW_VERSION,
    state: "WORKBENCH",
    version: 1,
    snapshotId: randomUUID(),
    candidates: [],
    confirmed: [],
    materials,
    recommendationSetId: randomUUID(),
    recommendations: [],
    draft: {
      cupId: "straight_300",
      portions: materials.map((m) => ({ materialId: m.id, amountMl: 0 })),
      preferences: null,
      version: 1,
      source: "manual",
      proposalId: null,
    },
    proposal: null,
    result: null,
    feedback: null,
    feedbackHistory: [],
    imageId: null,
  };
}
function output(s: VirtualSession) {
  return {
    portions: s.materials.map((m) => ({ materialId: m.id, amountMl: 100 })),
    reason: "private-model-answer",
    unusedReasons: {},
    unmetGoals: [],
  };
}
function response(value: unknown) {
  return {
    id: "synthetic-upstream-id",
    choices: [{ message: { content: JSON.stringify(value) }, finish_reason: "stop" }],
  };
}
let log: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  sdk.mockReset();
  log = vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());
const events = () => log.mock.calls.map((call: unknown[]) => JSON.parse(String(call[0])));

describe("AI proposal reliability", () => {
  it.each([
    ["https://dashscope.aliyuncs.com/compatible-mode/v1", "qwen3.7-plus"],
    ["https://dashscope-intl.aliyuncs.com/compatible-mode/v1", "qwen3.7-plus-2026-05-26"],
    ["https://dashscope-us.aliyuncs.com/compatible-mode/v1", "qwen3.7-plus"],
  ])(
    "disables default thinking only for supported official endpoint %s and model %s",
    async (baseUrl, model) => {
      const s = session();
      sdk.mockResolvedValue(response(output(s)));
      await new QwenVirtualProvider({
        ...env,
        QWEN_BASE_URL: baseUrl,
        QWEN_RECIPE_MODEL: model,
      }).propose(s, () => {});
      expect(sdk.mock.calls[0][0]).toMatchObject({
        enable_thinking: false,
        response_format: { type: "json_object" },
      });
      expect(sdk.mock.calls[0][1]).toMatchObject({ timeout: 20000, maxRetries: 0 });
    },
  );
  it.each([
    ["https://custom.example/v1", "qwen3.7-plus"],
    ["https://dashscope.aliyuncs.com.attacker.example/v1", "qwen3.7-plus"],
    ["https://dashscope.aliyuncs.com/compatible-mode/v1", "qwq-plus"],
  ])("does not forward a vendor option to %s with %s", async (baseUrl, model) => {
    const s = session();
    sdk.mockResolvedValue(response(output(s)));
    await new QwenVirtualProvider({
      ...env,
      QWEN_BASE_URL: baseUrl,
      QWEN_RECIPE_MODEL: model,
    }).propose(s, () => {});
    expect(sdk.mock.calls[0][0]).not.toHaveProperty("enable_thinking");
  });
  it("retains the existing DeepSeek option", async () => {
    const s = session();
    sdk.mockResolvedValue(response(output(s)));
    await new QwenVirtualProvider({
      ...env,
      QWEN_BASE_URL: "https://api.deepseek.com",
      QWEN_RECIPE_MODEL: "deepseek-flash",
    }).propose(s, () => {});
    expect(sdk.mock.calls[0][0]).toMatchObject({ reasoning_effort: "none" });
    expect(sdk.mock.calls[0][0]).not.toHaveProperty("enable_thinking");
  });
  it("states non-null types and repairs the observed null fields without normalizing invalid output", async () => {
    const s = session();
    const invalid = { ...output(s), reason: null, unusedReasons: null, unmetGoals: null };
    sdk.mockImplementation(async (request) => {
      const prompt = String(request.messages[1].content);
      if (sdk.mock.calls.length === 1) return response(invalid);
      return response(
        prompt.includes("reason") &&
          prompt.includes("unusedReasons") &&
          prompt.includes("unmetGoals") &&
          prompt.includes("非空") &&
          prompt.includes("对象") &&
          prompt.includes("数组")
          ? output(s)
          : invalid,
      );
    });
    await expect(new QwenVirtualProvider(env).propose(s, () => {})).resolves.toEqual(output(s));
    const initial = String(sdk.mock.calls[0][0].messages[1].content);
    const second = String(sdk.mock.calls[1][0].messages[1].content);
    expect(second.startsWith(initial)).toBe(true);
    const correction = second.slice(initial.length);
    for (const field of ["reason", "unusedReasons", "unmetGoals"])
      expect(correction).toContain(field);
    expect(correction).toContain("校验");
    expect(correction).toContain("非空");
    expect(correction).toContain('"unusedReasons":{}');
    expect(correction).toContain('"unmetGoals":[]');
    expect(initial).toContain('"unusedReasons":{}');
    expect(initial).toContain('"unmetGoals":[]');
    expect(events()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          phase: "validation_failed",
          failure: "invalid_output",
          fields: expect.arrayContaining(["reason", "unusedReasons", "unmetGoals"]),
        }),
      ]),
    );
  });
  it("rejects repeated invalid null output and keeps the original draft intact", async () => {
    const s = session();
    const before = structuredClone(s);
    sdk.mockResolvedValue(response({ ...output(s), unusedReasons: null }));
    const validate = vi.fn();
    await expect(new QwenVirtualProvider(env).propose(s, validate)).rejects.toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      status: 503,
      message: expect.stringContaining("格式"),
    });
    expect(validate).not.toHaveBeenCalled();
    expect(s).toEqual(before);
    expect(sdk).toHaveBeenCalledTimes(2);
  });
  it("reports a timeout distinctly and does not retry an exhausted upstream request", async () => {
    const s = session();
    sdk.mockRejectedValue(
      Object.assign(new Error("private-upstream-body"), { name: "APIConnectionTimeoutError" }),
    );
    await expect(new QwenVirtualProvider(env).propose(s, () => {})).rejects.toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      status: 503,
      message: expect.stringContaining("超时"),
    });
    expect(sdk).toHaveBeenCalledTimes(1);
    expect(events()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          phase: "request_failed",
          failure: "timeout",
          elapsedMs: expect.any(Number),
        }),
      ]),
    );
  });
  it("logs safe correlation and status metadata without credentials, prompts, images or model content", async () => {
    const s = session();
    const requestId = randomUUID();
    sdk.mockResolvedValue(response(output(s)));
    await new QwenVirtualProvider(env, { requestId, sessionId: s.id }).propose(s, () => {});
    expect(events()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          phase: "request_started",
          operation: "proposal",
          requestId,
          sessionId: s.id,
          model: "qwen3.7-plus",
        }),
        expect.objectContaining({ phase: "output_validated", operation: "proposal", requestId }),
      ]),
    );
    for (const forbidden of [
      env.DASHSCOPE_API_KEY,
      ...s.materials.map((m) => m.name),
      "private-provenance",
      "private-model-answer",
    ])
      expect(JSON.stringify(log.mock.calls)).not.toContain(forbidden);
  });
  it("records authentication status but never upstream error details", async () => {
    const s = session();
    sdk.mockRejectedValue(
      Object.assign(new Error("secret-key-never-log"), {
        status: 401,
        error: { message: "private-upstream-body" },
      }),
    );
    await expect(new QwenVirtualProvider(env).propose(s, () => {})).rejects.toMatchObject({
      status: 503,
    });
    expect(events()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          phase: "request_failed",
          failure: "authentication",
          status: 401,
        }),
      ]),
    );
    expect(JSON.stringify(log.mock.calls)).not.toMatch(
      /secret-key-never-log|private-upstream-body/,
    );
    expect(sdk).toHaveBeenCalledTimes(1);
  });
  it("still rejects over-capacity and foreign-material proposals through the business validator", async () => {
    const s = session();
    const before = structuredClone(s);
    sdk.mockResolvedValue(
      response({ ...output(s), portions: [{ materialId: s.materials[0].id, amountMl: 400 }] }),
    );
    await expect(
      new QwenVirtualProvider(env).propose(s, (p) =>
        estimateMix(s.materials, { ...s.draft, portions: p.portions }),
      ),
    ).rejects.toMatchObject({ status: 503 });
    expect(s).toEqual(before);
    sdk.mockResolvedValue(
      response({ ...output(s), portions: [{ materialId: randomUUID(), amountMl: 100 }] }),
    );
    await expect(
      new QwenVirtualProvider(env).propose(s, (p) =>
        estimateMix(s.materials, { ...s.draft, portions: p.portions }),
      ),
    ).rejects.toMatchObject({ status: 503 });
    expect(s).toEqual(before);
  });
});
