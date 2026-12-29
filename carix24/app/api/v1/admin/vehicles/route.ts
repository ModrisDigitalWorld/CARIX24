import { ok, handle, preflight } from "@/lib/api";
import { requirePermission } from "@/lib/auth";
import { adminListQuery } from "@/modules/vehicles/vehicles.validation";
import { listForAdmin } from "@/modules/vehicles/vehicles.service";

export async function GET(req: Request) {
  try {
    await requirePermission(req, "vehicles.read");
    const q = adminListQuery.parse(Object.fromEntries(new URL(req.url).searchParams));
    const { rows, total } = await listForAdmin(q);
    return ok(rows, "Vehicles fetched", { page: q.page, pageSize: q.pageSize, total });
  } catch (e) { return handle(e); }
}

export const OPTIONS = preflight;
