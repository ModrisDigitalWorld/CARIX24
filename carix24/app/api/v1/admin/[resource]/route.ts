import { ok, handle, preflight, HttpError } from "@/lib/api";
import { requirePermission } from "@/lib/auth";
import { clientIp, pageOk, parseQuery } from "@/lib/admin";
import { registry } from "@/modules/admin/registry";

const find = async (p: Promise<{ resource: string }>) => { const h = registry[(await p).resource]; if (!h) throw new HttpError(404, "This admin module is not available yet"); return h; };

export async function GET(req: Request, ctx: { params: Promise<{ resource: string }> }) {
  try { const h = await find(ctx.params); await requirePermission(req, h.read); const q = parseQuery(req), { rows, total } = await h.list(q); return pageOk(rows, total, q); } catch (e) { return handle(e); }
}
export async function POST(req: Request, ctx: { params: Promise<{ resource: string }> }) {
  try { const h = await find(ctx.params); if (!h.create || !h.write) throw new HttpError(405, "Not supported"); const actor = await requirePermission(req, h.write); return ok(await h.create(await req.json(), { actor, ip: clientIp(req) }), "Created", {}, 201); } catch (e) { return handle(e); }
}
export const OPTIONS = preflight;
