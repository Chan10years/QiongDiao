import { randomUUID } from "node:crypto";
import { open, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { virtualRuntime } from "@/src/infrastructure/virtual/runtime";
import { handle, respond } from "@/src/infrastructure/virtual/http";
import { validateImage } from "@/src/infrastructure/uploads/validate-image";
import { normalizeImage } from "@/src/infrastructure/uploads/normalize-image";
import { readMultipartFormData } from "@/src/infrastructure/uploads/read-multipart";
import { VirtualError } from "@/src/domain/virtual/model";
import { fingerprintRequest } from "@/src/application/idempotency";
export const runtime = "nodejs";
export async function POST(request: Request, context: { params: Promise<{ sessionId: string }> }) {
  return handle(async () => {
    const { sessionId } = await context.params;
    z.string().uuid().parse(sessionId);
    const { env, repository } = virtualRuntime();
    const form = await readMultipartFormData(request, env.MAX_UPLOAD_BYTES + 65536);
    if (["requestId", "expectedVersion", "file"].some((field) => form.getAll(field).length !== 1))
      throw new VirtualError("INVALID_REQUEST", "上传必须包含唯一的照片、请求标识和版本。", 400);
    const requestId = z.string().uuid().parse(form.get("requestId"));
    const expectedVersion = z
      .string()
      .regex(/^\d+$/)
      .transform(Number)
      .pipe(z.number().int().nonnegative().safe())
      .parse(form.get("expectedVersion"));
    const file = form.get("file");
    if (!(file instanceof File)) throw new VirtualError("INVALID_REQUEST", "请选择照片。", 400);
    if (file.size > env.MAX_UPLOAD_BYTES)
      throw new VirtualError("FILE_TOO_LARGE", "图片文件过大。", 413);
    const bytes = Buffer.from(await file.arrayBuffer());
    let createdPath: string | undefined;
    try {
      const s = await repository.mutate(
        sessionId,
        requestId,
        expectedVersion,
        { action: "upload", digest: fingerprintRequest(bytes.toString("base64")) },
        async (s) => {
          if (s.recoveryRequired)
            throw new VirtualError("SESSION_RESTART_REQUIRED", "请重新选择液体开始调饮。", 409);
          if (s.state !== "SCAN") throw new VirtualError("INVALID_STATE", "请先返回拍照页。", 409);
          await validateImage(
            { filename: file.name, declaredMime: file.type, bytes },
            { maxBytes: env.MAX_UPLOAD_BYTES, maxPixels: env.MAX_IMAGE_PIXELS },
          );
          const image = await normalizeImage(bytes, { longEdge: env.IMAGE_LONG_EDGE });
          const id = randomUUID();
          const key = `virtual-${id}.jpg`;
          const imagePath = path.join(env.UPLOAD_DIR, key);
          // Only files created by this request are eligible for compensation.
          const handle = await open(imagePath, "wx");
          createdPath = imagePath;
          try {
            await handle.writeFile(image.bytes);
          } finally {
            await handle.close();
          }
          s.imageId = id;
          // New photos supplement confirmed drinks; replace only unconfirmed candidates.
          s.candidates = structuredClone(s.confirmed);
          s.snapshotId = randomUUID();
          s.draft.version++;
          s.result = null;
          s.proposal = null;
          s.feedback = null;
          s.feedbackHistory = [];
          return { session: s, image: { imageId: id, objectKey: key } };
        },
      );
      return respond(s);
    } catch (error) {
      if (createdPath) {
        try {
          await unlink(createdPath);
        } catch {
          console.error("virtual_upload_cleanup_failed", { sessionId, requestId });
        }
      }
      throw error;
    }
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
