import "server-only";
import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import { auditLogs, brands, carModels, carVariants, vehicleStatusHistory, vehicles } from "@/db/schema";

/** The owner's own listings with performance counts. Buyer identities are never selected. */
export const listOwnerVehicles = (userId: string) =>
  db.select({
    id: vehicles.id, slug: vehicles.slug, brand: brands.name, model: carModels.name, variant: carVariants.name, year: vehicles.manufacturingYear, status: vehicles.status,
    price: sql<string>`coalesce(${vehicles.sellingPrice}, ${vehicles.expectedPrice})`, views: vehicles.viewCount, createdAt: vehicles.createdAt,
    requests: sql<number>`(select count(*) from purchase_requests pr where pr.vehicle_id = ${vehicles.id})::int`,
    drives: sql<number>`(select count(*) from bookings b where b.vehicle_id = ${vehicles.id})::int`,
    note: sql<string | null>`(select h.note from vehicle_status_history h where h.vehicle_id = ${vehicles.id} order by h.created_at desc limit 1)`
  }).from(vehicles).innerJoin(carVariants, eq(carVariants.id, vehicles.variantId)).innerJoin(carModels, eq(carModels.id, carVariants.modelId)).innerJoin(brands, eq(brands.id, carModels.brandId))
    .where(and(eq(vehicles.ownerUserId, userId), isNull(vehicles.deletedAt))).orderBy(desc(vehicles.createdAt));

/** Owners may withdraw a listing that is still in review or live. Everything else goes through an admin. */
export async function withdrawVehicle(userId: string, vehicleId: string) {
  await db.transaction(async (tx) => {
    const [v] = await tx.select({ status: vehicles.status }).from(vehicles).where(and(eq(vehicles.id, vehicleId), eq(vehicles.ownerUserId, userId), isNull(vehicles.deletedAt))).for("update");
    if (!v) throw new HttpError(404, "Listing not found");
    if (!["pending", "under_review", "correction_requested", "published"].includes(v.status)) throw new HttpError(409, "This listing cannot be withdrawn");
    await tx.update(vehicles).set({ status: "inactive", updatedAt: new Date() }).where(eq(vehicles.id, vehicleId));
    await tx.insert(vehicleStatusHistory).values({ vehicleId, fromStatus: v.status, toStatus: "inactive", changedBy: userId, note: "Withdrawn by owner" });
    await tx.insert(auditLogs).values({ actorId: userId, action: "vehicle.withdrawn", entity: "vehicle", entityId: vehicleId });
  });
}
