import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { VirtualError, type VirtualSession } from "@/src/domain/virtual/model";
export const respond = (s: VirtualSession) =>
  NextResponse.json(
    {
      session: { id: s.id, state: s.state, version: s.version, flowVersion: s.flowVersion },
      data: s,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
export async function handle(operation: () => Promise<Response> | Response) {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof ZodError || error instanceof SyntaxError)
      return NextResponse.json(
        { error: { code: "INVALID_REQUEST", message: "输入格式不正确，请检查后重试。" } },
        { status: 400 },
      );
    if (
      error instanceof VirtualError ||
      (error instanceof Error && "status" in error && "code" in error)
    )
      return NextResponse.json(
        {
          error: {
            code: error.code,
            message: error.message,
            details: "details" in error ? error.details : undefined,
          },
        },
        { status: Number(error.status) },
      );
    console.error("virtual operation failed", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "暂时无法完成操作，请重试。" } },
      { status: 500 },
    );
  }
}
