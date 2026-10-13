import { beforeEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { unknownAttributes, type Drink } from "@/src/domain/virtual/model";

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
  beforeEach(() => {
    complete.mockReset();
  });
  const drinks = (): Drink[] =>
    ["茶", "椰奶"].map((name) => ({
      id: randomUUID(),
      name,
      category: "mixer",
      source: "manual",
      catalogId: null,
      liquid: true,
      alcohol: false,
      abv: 0,
      confirmed: true,
      attributes: unknownAttributes(),
    }));
  const item = (materialId: string) => ({
    materialId,
    color: "#123456",
    opacity: 0.5,
    flavors: ["甜"],
    basis: "known_category",
  });
  const response = (items: unknown[]) => ({
    choices: [{ message: { content: JSON.stringify({ items }) } }],
  });
  it("keeps recognized products with unknown appearance unmarked for later enrichment", async () => {
    complete.mockImplementation(async (request: { messages: { content: unknown }[] }) => {
      const prompt = request.messages[1].content;
      if (Array.isArray(prompt))
        return response([
          { name: "未知饮品", category: "mixer", liquid: true, alcohol: false, abv: 0 },
        ]);
      const materialId = String(prompt).match(/[0-9a-f]{8}-[0-9a-f-]{27,}/i)?.[0];
      return response([
        { materialId, color: null, opacity: null, flavors: null, basis: "unknown" },
      ]);
    });
    const recognized = await new QwenVirtualProvider(env).recognize(
      "data:image/jpeg;base64,dGVzdA==",
    );
    expect(recognized[0].name).toBe("未知饮品");
    expect(recognized[0].attributes).toEqual(unknownAttributes());
  });
  it.each(["duplicate", "missing", "foreign"])(
    "rejects %s material IDs after one unsuccessful repair",
    async (mode) => {
      const materials = drinks();
      const output = materials.map((m) => item(m.id));
      if (mode === "duplicate") output.push(item(materials[0].id));
      if (mode === "missing") output.pop();
      if (mode === "foreign") output[1] = item(randomUUID());
      complete.mockResolvedValue(response(output));
      await expect(
        new QwenVirtualProvider(env).estimateAttributes(materials),
      ).rejects.toMatchObject({ code: "PROVIDER_UNAVAILABLE", status: 503 });
      expect(complete).toHaveBeenCalledTimes(2);
    },
  );
  it("accepts the repaired complete ID set, preserving unknown attributes", async () => {
    const materials = drinks();
    const repaired = [
      item(materials[0].id),
      { materialId: materials[1].id, color: null, opacity: null, flavors: null, basis: "unknown" },
    ];
    complete
      .mockResolvedValueOnce(response([...repaired, item(materials[0].id)]))
      .mockResolvedValueOnce(response(repaired));
    expect((await new QwenVirtualProvider(env).estimateAttributes(materials)).items).toEqual(
      repaired,
    );
    expect(complete).toHaveBeenCalledTimes(2);
  });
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
