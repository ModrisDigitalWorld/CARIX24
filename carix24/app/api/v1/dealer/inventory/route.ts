import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { exportInventoryCsv, IMPORT_TEMPLATE } from "@/modules/dealer/bulk";
export const dynamic = "force-dynamic";
/** Dealer inventory export (or the blank import template with ?template=1). Spreadsheet-safe CSV. */
export async function GET(req: Request) {
  const c = await currentUser();
  if (!c) return NextResponse.json({ success: false, message: "Please log in", data: null, meta: {} }, { status: 401 });
  if (!c.roles.includes("dealer")) return NextResponse.json({ success: false, message: "Dealer accounts only", data: null, meta: {} }, { status: 403 });
  const template = new URL(req.url).searchParams.get("template") === "1";
  return new NextResponse(template ? IMPORT_TEMPLATE : await exportInventoryCsv(c.user.id), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${template ? "carix24-import-template" : "carix24-inventory"}.csv"`, "Cache-Control": "no-store" } });
}
