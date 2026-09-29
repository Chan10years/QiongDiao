import { z } from "zod";
import { virtualRuntime } from "@/src/infrastructure/virtual/runtime";
import { handle, respond } from "@/src/infrastructure/virtual/http";
export const runtime = "nodejs";
export async function GET(_request: Request, context: { params: Promise<{ sessionId: string }> }) {
  return handle(async () =>
    respond(
      virtualRuntime().repository.get(
        z
          .string()
          .uuid()
          .parse((await context.params).sessionId),
      ),
    ),
  );
}
