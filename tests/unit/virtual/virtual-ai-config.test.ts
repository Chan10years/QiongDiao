import { describe, expect, it } from "vitest";
import { VirtualAiConfigSchema } from "@/src/domain/virtual/ai-config";

const config = {
  baseUrl: "https://api.deepseek.com",
  apiKey: "test-key",
  visionModel: "vision-model",
  recipeModel: "recipe-model",
};

describe("virtual AI model configuration", () => {
  it("accepts a complete HTTPS or local model configuration", () => {
    expect(VirtualAiConfigSchema.parse(config)).toEqual(config);
    expect(
      VirtualAiConfigSchema.parse({ ...config, baseUrl: "http://127.0.0.1:1234/v1" }).baseUrl,
    ).toBe("http://127.0.0.1:1234/v1");
  });

  it("rejects missing credentials and unsafe URL forms", () => {
    for (const baseUrl of [
      "http://api.example.com",
      "https://user:password@api.example.com",
      "https://api.example.com/?key=secret",
    ])
      expect(VirtualAiConfigSchema.safeParse({ ...config, baseUrl }).success).toBe(false);
    expect(VirtualAiConfigSchema.safeParse({ ...config, apiKey: "" }).success).toBe(false);
  });
});
