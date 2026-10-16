import { z } from "zod";
import { virtualRuntime } from "@/src/infrastructure/virtual/runtime";
import { handle, respond } from "@/src/infrastructure/virtual/http";
import { VirtualAiConfigSchema } from "@/src/domain/virtual/ai-config";
import { VirtualSessionService } from "@/src/application/virtual/session-service";
export const runtime = "nodejs";
export async function POST(
  request: Request,
  context: { params: Promise<{ sessionId: string; action: string }> },
) {
  return handle(async () => {
    const { sessionId, action } = await context.params;
    const { aiConfig, ...body } = z
      .object({ aiConfig: VirtualAiConfigSchema.optional() })
      .passthrough()
      .parse(await request.json());
    const { repository, providerFor, service } = virtualRuntime();
    const selectedService =
      aiConfig || action === "mix-proposals" || action === "estimate-attributes"
        ? new VirtualSessionService(
            repository,
            providerFor(aiConfig, {
              sessionId,
              requestId: typeof body.requestId === "string" ? body.requestId : undefined,
            }),
          )
        : service;
    return respond(await selectedService.execute(z.string().uuid().parse(sessionId), action, body));
  });
}
export const PUT = POST;
