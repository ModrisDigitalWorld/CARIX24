import "server-only";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import { isUniqueViolation } from "@/lib/pg";
import { rateLimit } from "@/lib/ratelimit";
import { staffWith, withNotes } from "@/modules/notifications/notifications.service";
import { purchaseRequests, purchaseRequestHistory, vehicles, carVariants, carModels, brands } from "@/db/schema";
import type { PurchaseInput } from "../bookings/bookings.validation";

const OPEN = ["new", "assigned", "in_progress"] as const;

export async function createPurchaseRequest(userId: string, input: PurchaseInput) {
  await rateLimit(`purchase:${userId}`, 10, 3600);
  try {
    return await withNotes(async (tx, push) => {
      const [v] = await tx.select({ status: vehicles.status, owner: vehicles.ownerUserId }).from(vehicles).where(and(eq(vehicles.id, input.vehicleId), isNull(vehicles.deletedAt)));
      if (!v || v.status !== "published") throw new HttpError(404, "This car is no longer available");
      if (v.owner === userId) throw new HttpError(400, "You cannot buy your own listing");
      const [r] = await tx.insert(purchaseRequests).values({ vehicleId: input.vehicleId, buyerId: userId, offeredPrice: input.offeredPrice?.toString(), note: input.note }).returning();
      await tx.insert(purchaseRequestHistory).values({ requestId: r.id, toStatus: "new", changedBy: userId });
      for (const id of await staffWith(tx, "purchases.update")) push({ userId: id, title: "New purchase request", body: "A buyer submitted a purchase request. Assign it to a team member." });
      return r;
    });
  } catch (e) { if (isUniqueViolation(e)) throw new HttpError(409, "You already have an open purchase request for this car"); throw e; }
}

export async function cancelPurchaseRequest(userId: string, requestId: string) {
  await db.transaction(async (tx) => {
    const res = await tx.update(purchaseRequests).set({ status: "cancelled", updatedAt: new Date() })
      .where(and(eq(purchaseRequests.id, requestId), eq(purchaseRequests.buyerId, userId), inArray(purchaseRequests.status, [...OPEN]))).returning({ id: purchaseRequests.id });
    if (!res.length) throw new HttpError(404, "No open request found");
    await tx.insert(purchaseRequestHistory).values({ requestId, toStatus: "cancelled", changedBy: userId, note: "Cancelled by buyer" });
  });
}

export const listPurchaseRequests = (userId: string) =>
  db.select({ id: purchaseRequests.id, slug: vehicles.slug, brand: brands.name, model: carModels.name, variant: carVariants.name, year: vehicles.manufacturingYear, offeredPrice: purchaseRequests.offeredPrice, status: purchaseRequests.status, createdAt: purchaseRequests.createdAt })
    .from(purchaseRequests).innerJoin(vehicles, eq(vehicles.id, purchaseRequests.vehicleId)).innerJoin(carVariants, eq(carVariants.id, vehicles.variantId))
    .innerJoin(carModels, eq(carModels.id, carVariants.modelId)).innerJoin(brands, eq(brands.id, carModels.brandId))
    .where(eq(purchaseRequests.buyerId, userId)).orderBy(desc(purchaseRequests.createdAt));
