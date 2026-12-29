import "server-only";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import { favorites, vehicles } from "@/db/schema";

/** Adds or removes a favorite. Returns true when the car is now saved. */
export async function toggleFavorite(userId: string, vehicleId: string) {
  const removed = await db.delete(favorites).where(and(eq(favorites.userId, userId), eq(favorites.vehicleId, vehicleId))).returning({ id: favorites.id });
  if (removed.length) return false;
  const [v] = await db.select({ status: vehicles.status }).from(vehicles).where(and(eq(vehicles.id, vehicleId), isNull(vehicles.deletedAt)));
  if (!v || v.status !== "published") throw new HttpError(404, "This car is no longer available");
  await db.insert(favorites).values({ userId, vehicleId }).onConflictDoNothing();
  return true;
}
export const isFavorite = async (userId: string, vehicleId: string) => (await db.select({ id: favorites.id }).from(favorites).where(and(eq(favorites.userId, userId), eq(favorites.vehicleId, vehicleId)))).length > 0;
export const favoriteIds = async (userId: string) => (await db.select({ v: favorites.vehicleId }).from(favorites).where(eq(favorites.userId, userId)).orderBy(desc(favorites.createdAt))).map((r) => r.v);
