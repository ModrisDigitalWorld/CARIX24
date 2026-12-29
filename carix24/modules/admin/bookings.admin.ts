import "server-only";
import { and, desc, eq, ilike, or, sql, SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import { like, type Ctx, type ListQuery } from "@/lib/admin";
import { withNotes } from "@/modules/notifications/notifications.service";
import { auditLogs, bookings, bookingStatusHistory, brands, carModels, carVariants, users, vehicles } from "@/db/schema";
import { canMoveBooking, type BookingStatus } from "@/modules/bookings/bookings.rules";

export async function listBookings(q: ListQuery) {
  const w: SQL[] = [];
  if (q.status) w.push(sql`${bookings.status}::text = ${q.status}`);
  if (q.q) w.push(or(ilike(users.name, like(q.q)), ilike(brands.name, like(q.q)), ilike(carModels.name, like(q.q)))!);
  const from = () => db.select({ id: bookings.id, year: vehicles.manufacturingYear, brand: brands.name, model: carModels.name, variant: carVariants.name, buyer: users.name, preferredAt: bookings.preferredAt, status: bookings.status }).from(bookings)
    .innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId)).innerJoin(carVariants, eq(carVariants.id, vehicles.variantId)).innerJoin(carModels, eq(carModels.id, carVariants.modelId)).innerJoin(brands, eq(brands.id, carModels.brandId)).innerJoin(users, eq(users.id, bookings.buyerId));
  const [rows, [{ n }]] = await Promise.all([from().where(and(...w)).orderBy(desc(bookings.createdAt)).limit(q.pageSize).offset((q.page - 1) * q.pageSize),
    db.select({ n: sql<number>`count(*)::int` }).from(bookings).innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId)).innerJoin(carVariants, eq(carVariants.id, vehicles.variantId)).innerJoin(carModels, eq(carModels.id, carVariants.modelId)).innerJoin(brands, eq(brands.id, carModels.brandId)).innerJoin(users, eq(users.id, bookings.buyerId)).where(and(...w))]);
  return { total: n, rows: rows.map((r) => ({ id: r.id, vehicle: `${r.year} ${r.brand} ${r.model} ${r.variant}`, buyer: r.buyer, slot: r.preferredAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) + " IST", preferredAt: r.preferredAt.toISOString(), status: r.status })) };
}
export const bookingPatch = z.object({ status: z.enum(["confirmed", "rescheduled", "cancelled", "completed"]).optional(), preferredAt: z.coerce.date().optional(), note: z.string().trim().max(500).optional() })
  .refine((v) => v.status || v.preferredAt, "Provide a status or a new time");

export async function updateBooking(id: string, body: unknown, { actor, ip }: Ctx) {
  const p = bookingPatch.parse(body), to = (p.status ?? "rescheduled") as BookingStatus;
  if (p.preferredAt && p.preferredAt.getTime() < Date.now()) throw new HttpError(422, "Choose a time in the future");
  if (p.preferredAt && to !== "rescheduled" && to !== "confirmed") throw new HttpError(422, "A new time can only be set when rescheduling or confirming");
  return withNotes(async (tx, push) => {
    const [b] = await tx.select({ status: bookings.status, buyerId: bookings.buyerId }).from(bookings).where(eq(bookings.id, id)).for("update");
    if (!b) throw new HttpError(404, "Booking not found");
    if (!canMoveBooking(b.status, to)) throw new HttpError(409, `Cannot move a ${b.status} booking to ${to}`);
    await tx.update(bookings).set({ status: to, updatedAt: new Date(), ...(p.preferredAt && { preferredAt: p.preferredAt }) }).where(eq(bookings.id, id));
    await tx.insert(bookingStatusHistory).values({ bookingId: id, fromStatus: b.status, toStatus: to, changedBy: actor.id, note: p.note });
    await tx.insert(auditLogs).values({ actorId: actor.id, action: `booking.${to}`, entity: "booking", entityId: id, ip });
    const T: Partial<Record<BookingStatus, [string, string]>> = { confirmed: ["Test drive confirmed", "Your test drive is confirmed."], rescheduled: ["Test drive rescheduled", "Your test drive time was changed. Please check the new time."], cancelled: ["Test drive cancelled", "Your test drive was cancelled by our team."], completed: ["Test drive completed", "Thanks for taking the test drive."] };
    const when = (p.preferredAt ?? null)?.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
    if (T[to]) push({ userId: b.buyerId, title: T[to]![0], body: `${T[to]![1]}${when ? `\n\nNew time: ${when} IST.` : ""}${p.note ? `\n\nNote: ${p.note}` : ""}`, link: "/dashboard/bookings", email: to !== "completed" });
    return { id, status: to };
  });
}
