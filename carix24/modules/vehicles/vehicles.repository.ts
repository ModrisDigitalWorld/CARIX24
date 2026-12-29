import "server-only";
import { and, desc, eq, ilike, isNull, or, sql, SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { withNotes } from "@/modules/notifications/notifications.service";
import { vehicles, users, carVariants, carModels, brands, vehicleStatusHistory, auditLogs } from "@/db/schema";

type Status = typeof vehicles.$inferSelect["status"];

export async function adminList(o: { page: number; pageSize: number; q?: string; status?: Status }) {
  const where: SQL[] = [isNull(vehicles.deletedAt)];
  if (o.status) where.push(eq(vehicles.status, o.status));
  if (o.q) where.push(or(ilike(brands.name, `%${o.q}%`), ilike(carModels.name, `%${o.q}%`), ilike(users.name, `%${o.q}%`))!);
  const base = db.select({
    id: vehicles.id, brand: brands.name, model: carModels.name, variant: carVariants.name, year: vehicles.manufacturingYear,
    owner: users.name, price: vehicles.expectedPrice, status: vehicles.status
  }).from(vehicles)
    .innerJoin(carVariants, eq(carVariants.id, vehicles.variantId)).innerJoin(carModels, eq(carModels.id, carVariants.modelId))
    .innerJoin(brands, eq(brands.id, carModels.brandId)).innerJoin(users, eq(users.id, vehicles.ownerUserId))
    .where(and(...where));
  const rows = await base.orderBy(desc(vehicles.createdAt)).limit(o.pageSize).offset((o.page - 1) * o.pageSize);
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(vehicles)
    .innerJoin(carVariants, eq(carVariants.id, vehicles.variantId)).innerJoin(carModels, eq(carModels.id, carVariants.modelId))
    .innerJoin(brands, eq(brands.id, carModels.brandId)).innerJoin(users, eq(users.id, vehicles.ownerUserId)).where(and(...where));
  return { rows, total: count };
}

/** Status change + history + audit log in ONE transaction. Returns null if the vehicle does not exist. */
const OWNER_MSG: Partial<Record<Status, [string, string, boolean]>> = {
  published: ["Your listing is live", "Your car was approved and is now visible to buyers.", true],
  rejected: ["Your listing was not approved", "Our team could not approve your listing.", true],
  correction_requested: ["Your listing needs changes", "Our team asked for corrections before it can go live.", true],
  under_review: ["Your listing is under review", "Our team has started reviewing your listing.", false],
  sold: ["Your car is marked as sold", "Your listing was marked as sold.", true]
};
/** Status change + history + audit + owner notification in ONE transaction. Returns null if the vehicle does not exist. */
export function changeStatus(id: string, to: Status, actorId: string, canMove: (from: Status, to: Status) => boolean, note?: string, ip?: string) {
  return withNotes(async (tx, push) => {
    const [v] = await tx.select({ status: vehicles.status, owner: vehicles.ownerUserId, slug: vehicles.slug }).from(vehicles).where(and(eq(vehicles.id, id), isNull(vehicles.deletedAt))).for("update");
    if (!v) return null;
    if (!canMove(v.status, to)) return { invalid: v.status } as const;
    await tx.update(vehicles).set({ status: to, updatedAt: new Date(), ...(to === "published" && { publishedAt: new Date(), sellingPrice: sql`coalesce(${vehicles.sellingPrice}, ${vehicles.expectedPrice})` }) }).where(eq(vehicles.id, id));
    await tx.insert(vehicleStatusHistory).values({ vehicleId: id, fromStatus: v.status, toStatus: to, changedBy: actorId, note });
    await tx.insert(auditLogs).values({ actorId, action: `vehicle.status.${to}`, entity: "vehicle", entityId: id, metadata: JSON.stringify({ from: v.status, note }), ip });
    const m = OWNER_MSG[to]; if (m && v.owner !== actorId) push({ userId: v.owner, title: m[0], body: note ? `${m[1]}\n\nNote from our team: ${note}` : m[1], link: to === "published" ? `/cars/${v.slug}` : "/seller/dashboard", email: m[2] });
    return { from: v.status, to } as const;
  });
}

export function softDelete(id: string, actorId: string, ip?: string) {
  return db.transaction(async (tx) => {
    const res = await tx.update(vehicles).set({ deletedAt: new Date(), status: "inactive" }).where(and(eq(vehicles.id, id), isNull(vehicles.deletedAt))).returning({ id: vehicles.id });
    if (!res.length) return false;
    await tx.insert(auditLogs).values({ actorId, action: "vehicle.removed", entity: "vehicle", entityId: id, ip });
    return true;
  });
}
