import { z } from "zod";
import { ok, handle, preflight } from "@/lib/api";
import { requirePermission } from "@/lib/auth";
import { clientIp } from "@/lib/admin";
import { adminStatusBody } from "@/modules/vehicles/vehicles.validation";
import { updateStatus, remove } from "@/modules/vehicles/vehicles.service";
import { editVehicle, vehicleReview } from "@/modules/vehicles/vehicles.admin";

const idParam = z.string().uuid();
type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx) {
  try { const id = idParam.parse((await ctx.params).id); await requirePermission(req, "vehicles.read"); return ok(await vehicleReview(id), "Vehicle fetched"); } catch (e) { return handle(e); }
}
/** Body with "status" changes the workflow state; otherwise it edits price, badge, highlight or featured flag. */
export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const id = idParam.parse((await ctx.params).id), raw = await req.json();
    if (raw && typeof raw === "object" && "status" in raw) {
      const body = adminStatusBody.parse(raw);
      const needs = ["published", "rejected", "correction_requested", "under_review"].includes(body.status) ? "vehicles.approve" : "vehicles.update";
      const actor = await requirePermission(req, needs);
      return ok(await updateStatus(id, body.status, actor.id, body.note, clientIp(req)), "Vehicle status updated");
    }
    const actor = await requirePermission(req, "vehicles.update");
    return ok(await editVehicle(id, raw, { actor, ip: clientIp(req) }), "Vehicle updated");
  } catch (e) { return handle(e); }
}
export async function DELETE(req: Request, ctx: Ctx) {
  try { const id = idParam.parse((await ctx.params).id); const actor = await requirePermission(req, "vehicles.delete"); await remove(id, actor.id, clientIp(req)); return ok(null, "Vehicle removed"); } catch (e) { return handle(e); }
}
export const OPTIONS = preflight;
