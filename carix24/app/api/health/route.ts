import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
/** Uptime check. Reports only ok/degraded, never error details. */
export async function GET() {
  try { await db.execute(sql`select 1`); return NextResponse.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } }); }
  catch (e) { console.error("health check failed", e); return NextResponse.json({ status: "degraded" }, { status: 503, headers: { "Cache-Control": "no-store" } }); }
}
