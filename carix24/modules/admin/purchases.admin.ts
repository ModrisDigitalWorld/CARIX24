import "server-only";
import { aliasedTable, and, desc, eq, ilike, inArray, or, sql, SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import { like, type Ctx, type ListQuery } from "@/lib/admin";
import { isStaffRole } from "@/lib/roles";
import { withNotes } from "@/modules/notifications/notifications.service";
import { auditLogs, bookings, bookingStatusHistory, brands, carModels, carVariants, purchaseRequestHistory, purchaseRequests, roles, transactionRecords, userRoles, users, vehicles, vehicleStatusHistory } from "@/db/schema";
import { canMovePurchase, type PurchaseStatus } from "@/modules/purchase-requests/purchase.rules";

const buyer = users, staff = aliasedTable(users, "staff");
export async function listPurchases(q: ListQuery) {
  const w: SQL[] = [];
  if (q.status) w.push(sql`${purchaseRequests.status}::text = ${q.status}`);
  if (q.q) w.push(or(ilike(buyer.name, like(q.q)), ilike(brands.name, like(q.q)), ilike(carModels.name, like(q.q)))!);
  const base = <T extends object>(sel: T) => db.select(sel as never).from(purchaseRequests).innerJoin(vehicles, eq(vehicles.id, purchaseRequests.vehicleId)).innerJoin(carVariants, eq(carVariants.id, vehicles.variantId)).innerJoin(carModels, eq(carModels.id, carVariants.modelId)).innerJoin(brands, eq(brands.id, carModels.brandId)).innerJoin(buyer, eq(buyer.id, purchaseRequests.buyerId)).leftJoin(staff, eq(staff.id, purchaseRequests.assignedTo));
  const rows = (await (base({ id: purchaseRequests.id, year: vehicles.manufacturingYear, brand: brands.name, model: carModels.name, variant: carVariants.name, buyer: buyer.name, assignee: staff.name, offeredPrice: purchaseRequests.offeredPrice, status: purchaseRequests.status }) as any).where(and(...w)).orderBy(desc(purchaseRequests.createdAt)).limit(q.pageSize).offset((q.page - 1) * q.pageSize)) as any[];
  const [{ n }] = (await (base({ n: sql<number>`count(*)::int` }) as any).where(and(...w))) as { n: number }[];
  return { total: n, rows: rows.map((r) => ({ id: r.id, vehicle: `${r.year} ${r.brand} ${r.model} ${r.variant}`, buyer: r.buyer, assignee: r.assignee ?? "Unassigned", offeredPrice: r.offeredPrice, status: r.status })) };
}
export const purchasePatch = z.object({ status: z.enum(["assigned", "in_progress", "completed", "cancelled"]).optional(), assignToMe: z.boolean().optional(), assignedTo: z.string().uuid().optional(), finalPrice: z.coerce.number().positive().max(1e9).optional(), note: z.string().trim().max(500).optional() })
  .refine((v) => v.status || v.assignToMe || v.assignedTo, "Nothing to update");

export async function updatePurchase(id: string, body: unknown, { actor, ip }: Ctx) {
  const p = purchasePatch.parse(body), assignee = p.assignedTo ?? (p.assignToMe ? actor.id : undefined);
  return withNotes(async (tx, push) => {
    const [r] = await tx.select().from(purchaseRequests).where(eq(purchaseRequests.id, id)).for("update");
    if (!r) throw new HttpError(404, "Request not found");
    if (assignee) { const rs = await tx.select({ n: roles.name }).from(userRoles).innerJoin(roles, eq(roles.id, userRoles.roleId)).where(eq(userRoles.userId, assignee)); if (!rs.some((x) => isStaffRole(x.n))) throw new HttpError(422, "Requests can only be assigned to staff"); }
    let to: PurchaseStatus = r.status; if (p.status) to = p.status; else if (assignee && r.status === "new") to = "assigned";
    if (to !== r.status && !canMovePurchase(r.status, to)) throw new HttpError(409, `Cannot move a ${r.status.replace("_", " ")} request to ${to.replace("_", " ")}`);
    if (to === r.status && !assignee) throw new HttpError(409, `Request is already ${to.replace("_", " ")}`);
    await tx.update(purchaseRequests).set({ status: to, updatedAt: new Date(), ...(assignee && { assignedTo: assignee }) }).where(eq(purchaseRequests.id, id));
    if (to !== r.status || assignee) await tx.insert(purchaseRequestHistory).values({ requestId: id, fromStatus: r.status, toStatus: to, changedBy: actor.id, note: p.note ?? (assignee && to === r.status ? "Reassigned" : undefined) });
    if (to === "completed") {
      const [v] = await tx.select({ status: vehicles.status, price: vehicles.sellingPrice }).from(vehicles).where(eq(vehicles.id, r.vehicleId)).for("update");
      if (!v || v.status !== "published") throw new HttpError(409, "The car is no longer published, so the sale cannot be completed");
      const finalPrice = p.finalPrice ?? Number(r.offeredPrice ?? v.price ?? 0); if (!(finalPrice > 0)) throw new HttpError(422, "Enter the final sale price");
      await tx.insert(transactionRecords).values({ requestId: id, vehicleId: r.vehicleId, buyerId: r.buyerId, finalPrice: String(finalPrice), completedBy: actor.id });
      await tx.update(vehicles).set({ status: "sold", updatedAt: new Date() }).where(eq(vehicles.id, r.vehicleId));
      await tx.insert(vehicleStatusHistory).values({ vehicleId: r.vehicleId, fromStatus: "published", toStatus: "sold", changedBy: actor.id, note: "Sale completed" });
      const others = await tx.update(purchaseRequests).set({ status: "cancelled", updatedAt: new Date() }).where(and(eq(purchaseRequests.vehicleId, r.vehicleId), inArray(purchaseRequests.status, ["new", "assigned", "in_progress"]), sql`${purchaseRequests.id} <> ${id}`)).returning({ id: purchaseRequests.id, buyerId: purchaseRequests.buyerId });
      if (others.length) await tx.insert(purchaseRequestHistory).values(others.map((o) => ({ requestId: o.id, toStatus: "cancelled" as const, changedBy: actor.id, note: "Car sold to another buyer" })));
      for (const o of others) push({ userId: o.buyerId, title: "This car has been sold", body: "Another buyer completed the purchase, so your request was closed. Browse similar cars on Carix24.", link: "/buy-cars", email: true });
      const bk = await tx.update(bookings).set({ status: "cancelled", updatedAt: new Date() }).where(and(eq(bookings.vehicleId, r.vehicleId), inArray(bookings.status, ["requested", "confirmed", "rescheduled"]))).returning({ id: bookings.id });
      if (bk.length) await tx.insert(bookingStatusHistory).values(bk.map((b) => ({ bookingId: b.id, toStatus: "cancelled" as const, changedBy: actor.id, note: "Car sold" })));
    }
    await tx.insert(auditLogs).values({ actorId: actor.id, action: `purchase.${to}`, entity: "purchase_request", entityId: id, ip });
    const T: Partial<Record<PurchaseStatus, [string, string, boolean]>> = { assigned: ["Your purchase request was received", "A team member has been assigned to your request and will contact you.", false], in_progress: ["Your purchase request is in progress", "Our team is coordinating your purchase.", false], completed: ["Purchase completed", "Your purchase has been completed. Congratulations on your new car!", true], cancelled: ["Purchase request cancelled", "Your purchase request was cancelled by our team.", true] };
    if (to !== r.status && T[to]) push({ userId: r.buyerId, title: T[to]![0], body: p.note ? `${T[to]![1]}\n\nNote: ${p.note}` : T[to]![1], link: "/dashboard/requests", email: T[to]![2] });
    return { id, status: to };
  });
}
