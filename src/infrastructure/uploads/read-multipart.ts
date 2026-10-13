export class RequestBodyTooLargeError extends Error {
  readonly code = "FILE_TOO_LARGE" as const;
  readonly status = 413 as const;

  constructor() {
    super("图片请求体过大");
    this.name = "RequestBodyTooLargeError";
  }
}

export class UnsupportedMultipartRequestError extends Error {
  readonly code = "UNSUPPORTED_MEDIA_TYPE" as const;
  readonly status = 415 as const;

  constructor() {
    super("图片上传必须使用 multipart/form-data");
    this.name = "UnsupportedMultipartRequestError";
  }
}

export class MalformedMultipartRequestError extends Error {
  readonly code = "INVALID_REQUEST" as const;
  readonly status = 400 as const;

  constructor() {
    super("multipart/form-data 请求无法解析");
    this.name = "MalformedMultipartRequestError";
  }
}

async function readRequestWithinLimit(request: Request, maxBytes: number): Promise<Request> {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const contentLength = contentLengthHeader.trim();
    if (!/^\d+$/.test(contentLength)) {
      throw new MalformedMultipartRequestError();
    }
    if (!Number.isSafeInteger(Number(contentLength)) || Number(contentLength) > maxBytes) {
      throw new RequestBodyTooLargeError();
    }
  }

  if (request.body === null) {
    return request;
  }

  const reader = request.body.getReader();
  const chunks: Buffer[] = [];
  let total = 0;

  try {
    while (true) {
      const next = await reader.read();
      if (next.done) break;

      total += next.value.byteLength;
      if (total > maxBytes) {
        throw new RequestBodyTooLargeError();
      }
      chunks.push(Buffer.from(next.value));
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    if (error instanceof RequestBodyTooLargeError) {
      throw error;
    }
    throw new MalformedMultipartRequestError();
  } finally {
    reader.releaseLock();
  }

  const headers = new Headers(request.headers);
  headers.delete("content-length");
  return new Request(request.url, {
    method: request.method,
    headers,
    body: Buffer.concat(chunks, total),
  });
}

export async function readMultipartFormData(request: Request, maxBytes: number): Promise<FormData> {
  const contentType = request.headers.get("content-type")?.trim() ?? "";
  if (!/^multipart\/form-data\b/i.test(contentType)) {
    throw new UnsupportedMultipartRequestError();
  }
  if (!/;\s*boundary\s*=/i.test(contentType)) {
    throw new MalformedMultipartRequestError();
  }

  const boundedRequest = await readRequestWithinLimit(request, maxBytes);
  try {
    return await boundedRequest.formData();
  } catch {
    throw new MalformedMultipartRequestError();
  }
}
