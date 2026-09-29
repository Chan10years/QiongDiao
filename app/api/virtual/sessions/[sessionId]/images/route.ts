import { randomUUID } from "node:crypto";
import { writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { virtualRuntime } from "@/src/infrastructure/virtual/runtime";
import { handle, respond } from "@/src/infrastructure/virtual/http";
import { validateImage } from "@/src/infrastructure/uploads/validate-image";
import { normalizeImage } from "@/src/infrastructure/uploads/normalize-image";
import { VirtualError } from "@/src/domain/virtual/model";
import { fingerprintRequest } from "@/src/application/idempotency";
export const runtime = "nodejs";
export async function POST(request: Request, context: { params: Promise<{ sessionId: string }> }) {
  return handle(async () => {
    const { sessionId } = await context.params;
    z.string().uuid().parse(sessionId);
    const { env, repository } = virtualRuntime();
    if (Number(request.headers.get("content-length")) > env.MAX_UPLOAD_BYTES + 65536)
      throw new VirtualError("FILE_TOO_LARGE", "图片文件过大。", 413);
    const form = await request.formData();
    const requestId = z.string().uuid().parse(form.get("requestId"));
    const expectedVersion = z.coerce.number().int().min(0).parse(form.get("expectedVersion"));
    const file = form.get("file");
    if (!(file instanceof File)) throw new VirtualError("INVALID_REQUEST", "请选择照片。", 400);
    if (file.size > env.MAX_UPLOAD_BYTES)
      throw new VirtualError("FILE_TOO_LARGE", "图片文件过大。", 413);
    const bytes = Buffer.from(await file.arrayBuffer());
    const s = await repository.mutate(
      sessionId,
      requestId,
      expectedVersion,
      { action: "upload", digest: fingerprintRequest(bytes.toString("base64")) },
      async (s) => {
        if (s.state !== "SCAN") throw new VirtualError("INVALID_STATE", "请先返回拍照页。", 409);
        await validateImage(
          { filename: file.name, declaredMime: file.type, bytes },
          { maxBytes: env.MAX_UPLOAD_BYTES, maxPixels: env.MAX_IMAGE_PIXELS },
        );
        const image = await normalizeImage(bytes, { longEdge: env.IMAGE_LONG_EDGE });
        const id = randomUUID();
        const key = `virtual-${id}.jpg`;
        await writeFile(path.join(env.UPLOAD_DIR, key), image.bytes, { flag: "wx" });
        repository.saveImage(sessionId, id, key);
        s.imageId = id;
        // A replacement photo starts a new recognition chain; old ingredients must not survive it.
        s.candidates = [];
        s.confirmed = [];
        s.materials = [];
        s.recommendations = [];
        s.snapshotId = randomUUID();
        s.recommendationSetId = randomUUID();
        s.draft = {
          version: s.draft.version + 1,
          cupId: "straight_300",
          portions: [],
          preferences: null,
          source: "manual",
          proposalId: null,
        };
        s.result = null;
        s.proposal = null;
        s.feedback = null;
        s.feedbackHistory = [];
        return s;
      },
    );
    return respond(s);
  });
}
export async function GET(request: Request, context: { params: Promise<{ sessionId: string }> }) {
  return handle(async () => {
    const { sessionId } = await context.params;
    const id = z.string().uuid().parse(new URL(request.url).searchParams.get("id"));
    const { env, repository } = virtualRuntime();
    const bytes = await readFile(path.join(env.UPLOAD_DIR, repository.findImage(sessionId, id)));
    return new Response(bytes, {
      headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, no-store" },
    });
  });
}
