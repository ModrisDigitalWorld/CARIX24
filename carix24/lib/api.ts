import { NextResponse } from "next/server";
import { ZodError } from "zod";
export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }
export const ok = (data: unknown, message = "OK", meta: Record<string, unknown> = {}, status = 200) =>
  NextResponse.json({ success: true, message, data, meta }, { status });
export function handle(e: unknown) {
  if (e instanceof HttpError) return NextResponse.json({ success: false, message: e.message, data: null, meta: {} }, { status: e.status });
  if (e instanceof ZodError) return NextResponse.json({ success: false, message: e.issues[0]?.message ?? "Validation failed", data: e.flatten(), meta: {} }, { status: 422 });
  console.error(e);
  return NextResponse.json({ success: false, message: "Internal server error", data: null, meta: {} }, { status: 500 });
}

/** CORS preflight. Allowed origin/headers are set in next.config.ts. */
export const preflight = () => new NextResponse(null, { status: 204 });
