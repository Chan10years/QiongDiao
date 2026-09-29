import { describe, expect, it, vi } from "vitest";

const complete = vi.hoisted(() => vi.fn());
vi.mock("openai", () => ({
  default: class MockOpenAI {
    readonly chat = { completions: { create: complete } };
  },
}));

import { QwenVirtualProvider } from "@/src/infrastructure/virtual/provider";
import type { AppEnvironment } from "@/src/config/env";

const env = {
  AI_MODE: "qwen",
  DASHSCOPE_API_KEY: "test-key",
  QWEN_BASE_URL: "https://api.deepseek.com",
  QWEN_RECIPE_MODEL: "deepseek-flash",
  QWEN_VISION_MODEL: "deepseek-flash",
} as AppEnvironment;

describe("virtual drink appearance", () => {
  it("adds the known liquid color to photo recognition, not the package color", async () => {
    complete.mockImplementation(async (request: { messages: { content: unknown }[] }) => {
      const prompt = request.messages[1].content;
      if (Array.isArray(prompt))
        return {
          choices: [
            {
              message: {
                content: JSON.stringify({
                  items: [
                    { name: "可口可乐", category: "mixer", liquid: true, alcohol: false, abv: 0 },
                  ],
                }),
              },
            },
          ],
        };
      const materialId = String(prompt).match(/[0-9a-f]{8}-[0-9a-f-]{27,}/i)?.[0];
      return {
        choices: [
          {
            message: {
              content: JSON.stringify({
                items: [
                  {
                    materialId,
                    color: "#3B1F0B",
                    opacity: 0.9,
                    flavors: ["甜", "焦糖", "气泡"],
                    basis: "known_product",
                  },
                ],
              }),
            },
          },
        ],
      };
    });

    const drinks = await new QwenVirtualProvider(env).recognize("data:image/jpeg;base64,dGVzdA==");

    expect(drinks).toHaveLength(1);
    expect(drinks[0].attributes).toMatchObject({
      color: "#3b1f0b",
      opacity: 0.9,
      flavors: ["甜", "焦糖", "气泡"],
      allergens: null,
      provenance: "ai-attributes:known_product",
    });
    expect(complete).toHaveBeenCalledTimes(2);
  });
});
