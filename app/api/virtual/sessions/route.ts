import { z } from "zod";
import { FLOW_VERSION } from "@/src/domain/virtual/model";
import { virtualRuntime } from "@/src/infrastructure/virtual/runtime";
import { handle, respond } from "@/src/infrastructure/virtual/http";
import { presetIds } from "@/src/domain/agriculture/presets";
export const runtime = "nodejs";
export async function POST(request: Request) {
  return handle(async () => {
    const p = z
      .object({
        requestId: z.string().uuid(),
        flowVersion: z.literal(FLOW_VERSION),
        presetId: z.enum(presetIds).optional(),
        experienceId: z.string().uuid(),
      })
      .strict()
      .parse(await request.json());
    return respond(virtualRuntime().repository.create(p.requestId, p.presetId, p.experienceId));
  });
}
