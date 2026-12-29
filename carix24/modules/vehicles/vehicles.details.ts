import "server-only";
import { and, asc, desc, eq, isNull, ne, sql } from "drizzle-orm";
import { latestInspection } from "@/modules/inspections/inspections.service";
import { db } from "@/lib/db";
import { vehicles, carVariants, carModels, brands, hubs, vehicleImages, vehicleFeatures } from "@/db/schema";

/**
 * Public car details. Deliberately selects an explicit column list: no owner id, no registration number, no contact data.
 */
export async function getPublishedVehicle(slug: string, countView = true) {
  const [v] = await db.select({
    id: vehicles.id, slug: vehicles.slug, brand: brands.name, brandSlug: brands.slug, model: carModels.name, bodyType: carModels.bodyType, variant: carVariants.name,
    fuel: carVariants.fuelType, transmission: carVariants.transmission, engineCc: carVariants.engineCc, seats: carVariants.seats,
    year: vehicles.manufacturingYear, registrationYear: vehicles.registrationYear, km: vehicles.kmDriven, owners: vehicles.ownershipCount, colour: vehicles.colour, rto: vehicles.rtoCode,
    insuranceType: vehicles.insuranceType, insuranceValidUntil: vehicles.insuranceValidUntil, city: vehicles.city, hub: hubs.name, hubAddress: hubs.address,
    price: vehicles.sellingPrice, badge: vehicles.badge, highlight: vehicles.highlight, description: vehicles.description, seller: sql<"dealer" | "individual">`case when ${vehicles.dealerId} is null then 'individual' else 'dealer' end`
  }).from(vehicles).innerJoin(carVariants, eq(carVariants.id, vehicles.variantId)).innerJoin(carModels, eq(carModels.id, carVariants.modelId)).innerJoin(brands, eq(brands.id, carModels.brandId))
    .leftJoin(hubs, eq(hubs.id, vehicles.hubId))
    .where(and(eq(vehicles.slug, slug), eq(vehicles.status, "published"), isNull(vehicles.deletedAt)));
  if (!v) return null;
  const [images, spin, features, inspection] = await Promise.all([
    db.select({ url: vehicleImages.url, category: vehicleImages.category, isPrimary: vehicleImages.isPrimary }).from(vehicleImages).where(and(eq(vehicleImages.vehicleId, v.id), ne(vehicleImages.category, "spin"))).orderBy(desc(vehicleImages.isPrimary), asc(vehicleImages.displayOrder)),
    db.select({ url: vehicleImages.url }).from(vehicleImages).where(and(eq(vehicleImages.vehicleId, v.id), eq(vehicleImages.category, "spin"))).orderBy(asc(vehicleImages.displayOrder)),
    db.select({ category: vehicleFeatures.category, name: vehicleFeatures.name, isTop: vehicleFeatures.isTop }).from(vehicleFeatures).where(eq(vehicleFeatures.vehicleId, v.id)).orderBy(asc(vehicleFeatures.category), asc(vehicleFeatures.name)),
    latestInspection(v.id)
  ]);
  if (countView) void db.update(vehicles).set({ viewCount: sql`${vehicles.viewCount} + 1` }).where(eq(vehicles.id, v.id)).catch(() => {});
  return { ...v, price: Number(v.price ?? 0), images, spin: spin.map((x) => x.url), features, inspection };
}
export const publishedSlugs = async (limit = 5000) => (await db.select({ s: vehicles.slug }).from(vehicles).where(and(eq(vehicles.status, "published"), isNull(vehicles.deletedAt))).limit(limit)).map((r) => r.s);
