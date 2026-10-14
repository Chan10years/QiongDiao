import { z } from "zod";
import { virtualRuntime } from "@/src/infrastructure/virtual/runtime";
import { handle } from "@/src/infrastructure/virtual/http";
const respond = (data: unknown) =>
  Response.json({ data }, { headers: { "Cache-Control": "no-store" } });
export const runtime = "nodejs";
export async function POST(request: Request) {
  return handle(async () => {
    const input = z
      .object({
        id: z.string().uuid().optional(),
        originId: z.string().optional(),
        step: z.number().int().min(0).optional(),
        pandanPart: z.enum(["pandan", "coconut", "blend"]).optional(),
      })
      .strict()
      .refine(
        (input) =>
          (input.originId === undefined &&
            input.pandanPart === undefined &&
            input.step === undefined) ||
          (input.id !== undefined &&
            input.step !== undefined &&
            ((input.originId !== undefined && input.pandanPart === undefined) ||
              (input.originId === undefined && input.pandanPart !== undefined))),
        "保存步骤需要完整的体验标识、产地和步骤。",
      )
      .parse(await request.json());
    const store = virtualRuntime().experiences;
    if (!input.id) return respond(store.create());
    if (input.pandanPart !== undefined && input.step !== undefined)
      return respond(store.advancePandan(input.id, input.pandanPart, input.step));
    if (input.originId !== undefined && input.step !== undefined)
      return respond(store.advance(input.id, input.originId, input.step));
    return respond(store.get(input.id));
  });
}
