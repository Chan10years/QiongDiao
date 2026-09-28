import { z } from "zod";

// DeepSeek exposes V4.1 Flash through this shorter API model identifier.
export const DEEPSEEK_V41_FLASH_PRESET = {
  baseUrl: "https://api.deepseek.com",
  visionModel: "deepseek-flash",
  recipeModel: "deepseek-flash",
} as const;

export const VirtualAiConfigSchema = z
  .object({
    baseUrl: z
      .string()
      .trim()
      .url()
      .max(300)
      .refine((value) => {
        const url = new URL(value);
        return (
          !url.username &&
          !url.password &&
          !url.search &&
          !url.hash &&
          (url.protocol === "https:" ||
            (url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)))
        );
      }, "请使用 HTTPS 地址；本地模型可使用 localhost HTTP"),
    apiKey: z.string().trim().min(1).max(512),
    visionModel: z.string().trim().min(1).max(120),
    recipeModel: z.string().trim().min(1).max(120),
  })
  .strict();

export type VirtualAiConfig = z.infer<typeof VirtualAiConfigSchema>;
