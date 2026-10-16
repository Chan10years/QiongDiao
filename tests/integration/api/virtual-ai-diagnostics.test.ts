import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createVirtualFixture, jsonRequest } from "@/tests/helpers/virtual-runtime";
import { VirtualSessionService } from "@/src/application/virtual/session-service";
import type { VirtualAiConfig } from "@/src/domain/virtual/ai-config";
const mocks = vi.hoisted(() => ({ runtime: undefined as unknown, complete: vi.fn() }));
vi.mock("openai", () => ({
  default: class {
    chat = { completions: { create: mocks.complete } };
  },
}));
vi.mock("@/src/infrastructure/virtual/runtime", () => ({ virtualRuntime: () => mocks.runtime }));
import { QwenVirtualProvider } from "@/src/infrastructure/virtual/provider";
import { POST } from "@/app/api/virtual/sessions/[sessionId]/[action]/route";
let fixture: ReturnType<typeof createVirtualFixture>;
let log: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  fixture = createVirtualFixture();
  mocks.complete.mockReset();
  log = vi.spyOn(console, "info").mockImplementation(() => {});
  const env = {
    ...fixture.env,
    AI_MODE: "qwen" as const,
    DASHSCOPE_API_KEY: "private-server-key",
    QWEN_BASE_URL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    QWEN_RECIPE_MODEL: "qwen3.7-plus",
    QWEN_VISION_MODEL: "qwen3-vl-plus",
  };
  const s = fixture.session;
  s.state = "WORKBENCH";
  s.materials = [
    {
      id: randomUUID(),
      catalogId: null,
      name: "private-test-drink",
      category: "mixer",
      source: "manual",
      liquid: true,
      alcohol: false,
      abv: 0,
      confirmed: true,
      attributes: {
        color: "#123456",
        opacity: 0.5,
        flavors: ["甜"],
        allergens: null,
        provenance: null,
        version: 1,
      },
    },
  ];
  s.draft.portions = [{ materialId: s.materials[0].id, amountMl: 0 }];
  fixture.db.sqlite
    .prepare("UPDATE virtual_sessions SET snapshot_json=? WHERE id=?")
    .run(JSON.stringify(s), s.id);
  mocks.runtime = {
    ...fixture.runtime,
    providerFor: (config?: VirtualAiConfig, context?: { requestId?: string; sessionId?: string }) =>
      new QwenVirtualProvider(
        config
          ? {
              ...env,
              DASHSCOPE_API_KEY: config.apiKey,
              QWEN_BASE_URL: config.baseUrl,
              QWEN_RECIPE_MODEL: config.recipeModel,
              QWEN_VISION_MODEL: config.visionModel,
            }
          : env,
        context,
      ),
    service: new VirtualSessionService(fixture.repository, new QwenVirtualProvider(env)),
  };
});
afterEach(() => {
  vi.restoreAllMocks();
  fixture.close();
});
it.each([false, true])(
  "correlates a successful AI route with request and session, browser override=%s",
  async (override) => {
    const s = fixture.session;
    const requestId = randomUUID();
    mocks.complete.mockResolvedValue({
      choices: [
        {
          message: {
            content: JSON.stringify({
              portions: [{ materialId: s.materials[0].id, amountMl: 200 }],
              reason: "test only",
              unusedReasons: {},
              unmetGoals: [],
            }),
          },
        },
      ],
    });
    const aiConfig = override
      ? {
          baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
          apiKey: "private-browser-key",
          recipeModel: "qwen3.7-plus",
          visionModel: "qwen3-vl-plus",
        }
      : undefined;
    const response = await POST(
      jsonRequest({
        requestId,
        expectedVersion: 0,
        draftVersion: 0,
        ...(aiConfig ? { aiConfig } : {}),
      }),
      { params: Promise.resolve({ sessionId: s.id, action: "mix-proposals" }) },
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data.proposal.reason).toBe("test only");
    const events = log.mock.calls.map((call: unknown[]) => JSON.parse(String(call[0])));
    expect(events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ phase: "request_started", requestId, sessionId: s.id }),
        expect.objectContaining({ phase: "output_validated", requestId }),
      ]),
    );
    expect(JSON.stringify(log.mock.calls)).not.toMatch(
      /private-server-key|private-browser-key|private-test-drink/,
    );
    expect(
      fixture.db.sqlite
        .prepare("SELECT response_json FROM virtual_requests WHERE request_id=?")
        .get(requestId),
    ).toBeTruthy();
  },
);
it("records invalid-output failure while rolling back the complete session, request and AI lease", async () => {
  const s = fixture.session;
  const requestId = randomUUID();
  const before = fixture.db.sqlite
    .prepare("SELECT snapshot_json FROM virtual_sessions WHERE id=?")
    .get(s.id);
  mocks.complete.mockResolvedValue({
    choices: [
      {
        message: {
          content: JSON.stringify({
            portions: [{ materialId: s.materials[0].id, amountMl: 200 }],
            reason: null,
            unusedReasons: null,
            unmetGoals: null,
          }),
        },
      },
    ],
  });
  const response = await POST(jsonRequest({ requestId, expectedVersion: 0, draftVersion: 0 }), {
    params: Promise.resolve({ sessionId: s.id, action: "mix-proposals" }),
  });
  expect(response.status).toBe(503);
  expect((await response.json()).error.message).toContain("格式");
  expect(
    fixture.db.sqlite.prepare("SELECT snapshot_json FROM virtual_sessions WHERE id=?").get(s.id),
  ).toEqual(before);
  expect(
    fixture.db.sqlite.prepare("SELECT * FROM virtual_requests WHERE request_id=?").get(requestId),
  ).toBeUndefined();
  expect(
    fixture.db.sqlite.prepare("SELECT * FROM virtual_ai_leases WHERE session_id=?").get(s.id),
  ).toBeUndefined();
  expect(log.mock.calls.map((call: unknown[]) => JSON.parse(String(call[0])))).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        phase: "validation_failed",
        failure: "invalid_output",
        requestId,
        sessionId: s.id,
      }),
    ]),
  );
});
