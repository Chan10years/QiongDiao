import { describe, expect, it, vi } from "vitest";

const openAIComplete = vi.hoisted(() => vi.fn());

vi.mock("openai", () => ({
  default: class MockOpenAI {
    readonly chat = { completions: { create: openAIComplete } };
  },
}));

import { OpenAIQwenRecipeClient } from "@/src/infrastructure/routes/recipe-route-dependencies";

describe("DeepSeek recipe compatibility", () => {
  it("uses the JSON format supported by DeepSeek and disables thinking", async () => {
    openAIComplete.mockResolvedValue({ choices: [{ message: { content: "{}" } }] });
    const client = new OpenAIQwenRecipeClient({
      apiKey: "test-key",
      baseURL: "https://api.deepseek.com",
    });

    await client.complete({
      operation: "generate",
      model: "deepseek-flash",
      prompt: "Return JSON",
      timeoutMs: 1_000,
      jsonSchema: { type: "object" },
    });

    expect(openAIComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        model: "deepseek-flash",
        reasoning_effort: "none",
        response_format: { type: "json_object" },
      }),
      expect.objectContaining({ maxRetries: 0 }),
    );
  });
});
