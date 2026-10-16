import { readFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { virtualRuntime } from "@/src/infrastructure/virtual/runtime";
import { handle, respond } from "@/src/infrastructure/virtual/http";
import { VirtualError, MAX_CAPTURED_DRINKS } from "@/src/domain/virtual/model";
import { VirtualAiConfigSchema } from "@/src/domain/virtual/ai-config";
export const runtime = "nodejs";
export async function POST(request: Request, context: { params: Promise<{ sessionId: string }> }) {
  return handle(async () => {
    const { sessionId } = await context.params;
    const p = z
      .object({
        requestId: z.string().uuid(),
        expectedVersion: z.number().int().min(0),
        imageId: z.string().uuid(),
        aiConfig: VirtualAiConfigSchema.optional(),
      })
      .strict()
      .parse(await request.json());
    const { env, repository, providerFor } = virtualRuntime();
    return respond(
      await repository.mutate(
        sessionId,
        p.requestId,
        p.expectedVersion,
        // The optional API key is request-only and must never enter persisted session metadata.
        {
          action: "recognition",
          requestId: p.requestId,
          expectedVersion: p.expectedVersion,
          imageId: p.imageId,
        },
        async (s) => {
          if (s.recoveryRequired)
            throw new VirtualError("SESSION_RESTART_REQUIRED", "请重新选择液体开始调饮。", 409);
          if (s.state !== "SCAN" || s.imageId !== p.imageId)
            throw new VirtualError("INVALID_STATE", "照片已变化，请重新识别。", 409);
          if (s.confirmed.length >= MAX_CAPTURED_DRINKS)
            throw new VirtualError(
              "INVALID_REQUEST",
              `最多保留 ${MAX_CAPTURED_DRINKS} 项饮品，请先移除部分材料。`,
              400,
            );
          const bytes = await readFile(
            path.join(env.UPLOAD_DIR, repository.findImage(sessionId, p.imageId)),
          );
          const recognized = await providerFor(p.aiConfig, {
            sessionId,
            requestId: p.requestId,
          }).recognize(`data:image/jpeg;base64,${bytes.toString("base64")}`);
          if (s.confirmed.length + recognized.length > MAX_CAPTURED_DRINKS)
            throw new VirtualError(
              "INVALID_REQUEST",
              `已确认与新识别饮品合计不能超过 ${MAX_CAPTURED_DRINKS} 项，请减少材料后重试。`,
              400,
            );
          s.candidates = [...structuredClone(s.confirmed), ...recognized];
          s.snapshotId = randomUUID();
          s.state = "CONFIRM";
          return s;
        },
        { ai: true },
      ),
    );
  });
}
