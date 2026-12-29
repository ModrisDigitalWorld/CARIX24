import "server-only";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import { isUniqueViolation } from "@/lib/pg";
import { rateLimit } from "@/lib/ratelimit";
import { staffWith, withNotes } from "@/modules/notifications/notifications.service";
import { bookings, bookingStatusHistory, vehicles, carVariants, carModels, brands } from "@/db/schema";
import { buildSlot } from "./bookings.rules";
import type { BookingInput } from "./bookings.validation";

const OPEN = ["requested", "confirmed", "rescheduled"] as const;

export async function createBooking(userId: string, input: BookingInput) {
  await rateLimit(`booking:${userId}`, 10, 3600);
  const preferredAt = buildSlot(input.date, input.slot);
  try {
    return await withNotes(async (tx, push) => {
      const [v] = await tx.select({ status: vehicles.status, owner: vehicles.ownerUserId }).from(vehicles).where(and(eq(vehicles.id, input.vehicleId), isNull(vehicles.deletedAt)));
      if (!v || v.status !== "published") throw new HttpError(404, "This car is no longer available");
      if (v.owner === userId) throw new HttpError(400, "You cannot book a test drive on your own listing");
      const [b] = await tx.insert(bookings).values({ vehicleId: input.vehicleId, buyerId: userId, preferredAt }).returning();
      await tx.insert(bookingStatusHistory).values({ bookingId: b.id, toStatus: "requested", changedBy: userId });
      for (const id of await staffWith(tx, "bookings.update")) push({ userId: id, title: "New test-drive request", body: `A buyer requested a test drive for ${preferredAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })} IST.` });
      return b;
    });
  } catch (e) { if (isUniqueViolation(e)) throw new HttpError(409, "You already have an open test-drive request for this car"); throw e; }
}

export async function cancelBooking(userId: string, bookingId: string) {
  await db.transaction(async (tx) => {
    const res = await tx.update(bookings).set({ status: "cancelled", updatedAt: new Date() })
      .where(and(eq(bookings.id, bookingId), eq(bookings.buyerId, userId), inArray(bookings.status, [...OPEN]))).returning({ id: bookings.id });
    if (!res.length) throw new HttpError(404, "No open booking found");
    await tx.insert(bookingStatusHistory).values({ bookingId, toStatus: "cancelled", changedBy: userId, note: "Cancelled by buyer" });
  });
}

export const listBookings = (userId: string) =>
  db.select({ id: bookings.id, slug: vehicles.slug, brand: brands.name, model: carModels.name, variant: carVariants.name, year: vehicles.manufacturingYear, preferredAt: bookings.preferredAt, status: bookings.status })
    .from(bookings).innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId)).innerJoin(carVariants, eq(carVariants.id, vehicles.variantId))
    .innerJoin(carModels, eq(carModels.id, carVariants.modelId)).innerJoin(brands, eq(brands.id, carModels.brandId))
    .where(eq(bookings.buyerId, userId)).orderBy(desc(bookings.createdAt));
