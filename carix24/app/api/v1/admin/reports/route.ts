import { ok, handle, preflight } from "@/lib/api";
import { requirePermission } from "@/lib/auth";
import { getReport } from "@/modules/admin/reports.admin";
export async function GET(req: Request) {
  try { await requirePermission(req, "reports.read"); const days = Number(new URL(req.url).searchParams.get("days") ?? 30); return ok(await getReport(days), "Report ready"); } catch (e) { return handle(e); }
}
export const OPTIONS = preflight;
