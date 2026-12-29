import { ok, handle, preflight, HttpError } from "@/lib/api";
import { requirePermission } from "@/lib/auth";
import { clientIp, uuid } from "@/lib/admin";
import { registry } from "@/modules/admin/registry";

type P = { params: Promise<{ resource: string; id: string }> };
const find = async (p: P["params"]) => { const { resource, id } = await p, h = registry[resource]; if (!h) throw new HttpError(404, "This admin module is not available yet"); return { h, id: uuid.parse(id) }; };

export async function GET(req: Request, ctx: P) {
  try { const { h, id } = await find(ctx.params); if (!h.get) throw new HttpError(405, "Not supported"); await requirePermission(req, h.read); return ok(await h.get(id), "OK"); } catch (e) { return handle(e); }
}
export async function PATCH(req: Request, ctx: P) {
  try { const { h, id } = await find(ctx.params); if (!h.update || !h.write) throw new HttpError(405, "Not supported"); const actor = await requirePermission(req, h.write); return ok(await h.update(id, await req.json(), { actor, ip: clientIp(req) }), "Updated"); } catch (e) { return handle(e); }
}
export async function DELETE(req: Request, ctx: P) {
  try { const { h, id } = await find(ctx.params); if (!h.remove || !h.write) throw new HttpError(405, "Not supported"); const actor = await requirePermission(req, h.write); await h.remove(id, { actor, ip: clientIp(req) }); return ok(null, "Deleted"); } catch (e) { return handle(e); }
}
export const OPTIONS = preflight;
