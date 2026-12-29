import "server-only";
import { HttpError } from "@/lib/api";
import * as repo from "./vehicles.repository";
import { canTransition } from "./vehicles.rules";

type Status = Parameters<typeof repo.changeStatus>[1];

export async function listForAdmin(q: Parameters<typeof repo.adminList>[0]) {
  const { rows, total } = await repo.adminList(q);
  return { rows: rows.map((r) => ({ id: r.id, title: `${r.year} ${r.brand} ${r.model} ${r.variant}`, owner: r.owner, price: r.price, status: r.status })), total };
}
export async function updateStatus(id: string, to: Status, actorId: string, note?: string, ip?: string) {
  const res = await repo.changeStatus(id, to, actorId, canTransition, note, ip);
  if (!res) throw new HttpError(404, "Vehicle not found");
  if ("invalid" in res) throw new HttpError(409, `Cannot move a ${String(res.invalid).replace(/_/g, " ")} vehicle to ${to.replace(/_/g, " ")}`);
  return res;
}
export async function remove(id: string, actorId: string, ip?: string) {
  if (!(await repo.softDelete(id, actorId, ip))) throw new HttpError(404, "Vehicle not found");
}
