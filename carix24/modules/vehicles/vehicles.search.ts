import "server-only";
import { and, asc, desc, eq, ilike, inArray, isNotNull, isNull, or, sql, SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { vehicles, carVariants, carModels, brands, hubs, vehicleImages } from "@/db/schema";
import { PAGE_SIZE, type Filters } from "./vehicles.filters";

function conditions(f: Filters): SQL[] {
  const c: SQL[] = [eq(vehicles.status, "published"), isNull(vehicles.deletedAt)];
  if (f.q) { const p = `%${f.q.replace(/[\\%_]/g, (m) => "\\" + m)}%`; c.push(or(ilike(brands.name, p), ilike(carModels.name, p), ilike(carVariants.name, p))!); }
  if (f.brands.length) c.push(inArray(brands.slug, f.brands));
  if (f.city) c.push(sql`lower(${vehicles.city}) = ${f.city.toLowerCase()}`);
  if (f.priceMin !== undefined) c.push(sql`${vehicles.sellingPrice} >= ${f.priceMin}`);
  if (f.priceMax !== undefined) c.push(sql`${vehicles.sellingPrice} <= ${f.priceMax}`);
  if (f.yearMin !== undefined) c.push(sql`${vehicles.manufacturingYear} >= ${f.yearMin}`);
  if (f.kmMax !== undefined) c.push(sql`${vehicles.kmDriven} <= ${f.kmMax}`);
  if (f.fuel.length) c.push(inArray(carVariants.fuelType, f.fuel));
  if (f.body.length) c.push(inArray(carModels.bodyType, f.body));
  if (f.transmission.length) c.push(inArray(carVariants.transmission, f.transmission));
  if (f.colours.length) c.push(inArray(sql`lower(${vehicles.colour})`, f.colours));
  if (f.ownerMax !== undefined) c.push(sql`${vehicles.ownershipCount} <= ${f.ownerMax}`);
  if (f.seats !== undefined) c.push(eq(carVariants.seats, f.seats));
  if (f.hub) c.push(eq(vehicles.hubId, f.hub));
  if (f.sellerType === "dealer") c.push(isNotNull(vehicles.dealerId));
  if (f.sellerType === "individual") c.push(isNull(vehicles.dealerId));
  return c;
}
export type CarCard = ReturnType<typeof toCard<{ id: string; slug: string; brand: string; model: string; variant: string; year: number; km: number; fuel: string; transmission: string; rto: string | null; price: string | null; city: string; hub: string | null; badge: "certified" | "certified_plus" | "budget" | null; highlight: string | null; image: string | null }>>;
const order = (s: Filters["sort"]) =>
  s === "price_asc" ? [asc(vehicles.sellingPrice)] : s === "price_desc" ? [desc(vehicles.sellingPrice)] : s === "newest" ? [desc(vehicles.publishedAt)]
  : s === "popular" ? [desc(vehicles.viewCount), desc(vehicles.publishedAt)] : [desc(vehicles.isFeatured), desc(vehicles.publishedAt)];


const cardFields = {
  id: vehicles.id, slug: vehicles.slug, brand: brands.name, model: carModels.name, variant: carVariants.name, year: vehicles.manufacturingYear, km: vehicles.kmDriven,
  fuel: carVariants.fuelType, transmission: carVariants.transmission, rto: vehicles.rtoCode, price: vehicles.sellingPrice, city: vehicles.city,
  hub: hubs.name, badge: vehicles.badge, highlight: vehicles.highlight, image: vehicleImages.url
};
const cardQuery = () => db.select(cardFields).from(vehicles)
  .innerJoin(carVariants, eq(carVariants.id, vehicles.variantId)).innerJoin(carModels, eq(carModels.id, carVariants.modelId)).innerJoin(brands, eq(brands.id, carModels.brandId))
  .leftJoin(hubs, eq(hubs.id, vehicles.hubId)).leftJoin(vehicleImages, and(eq(vehicleImages.vehicleId, vehicles.id), eq(vehicleImages.isPrimary, true)));
const toCard = <T extends { price: string | null }>(r: T) => ({ ...r, price: Number(r.price ?? 0) });

/** All filtering, sorting and paging happens in SQL. Only one page of rows ever leaves the database. */
export async function searchVehicles(f: Filters, pageSize = PAGE_SIZE) {
  const where = and(...conditions(f));
  const [rows, [{ n }]] = await Promise.all([
    cardQuery().where(where).orderBy(...order(f.sort)).limit(pageSize).offset((f.page - 1) * pageSize),
    db.select({ n: sql<number>`count(*)::int` }).from(vehicles)
      .innerJoin(carVariants, eq(carVariants.id, vehicles.variantId)).innerJoin(carModels, eq(carModels.id, carVariants.modelId)).innerJoin(brands, eq(brands.id, carModels.brandId)).where(where)
  ]);
  return { rows: rows.map(toCard), total: n, pages: Math.max(1, Math.ceil(n / pageSize)) };
}
/** Published cars by id, in the order requested (used by favorites). */
export async function carsByIds(ids: string[]) {
  if (!ids.length) return [];
  const rows = (await cardQuery().where(and(inArray(vehicles.id, ids), eq(vehicles.status, "published"), isNull(vehicles.deletedAt)))).map(toCard);
  return ids.map((id) => rows.find((r) => r.id === id)).filter((r): r is (typeof rows)[number] => !!r);
}

export async function brandFacets() {
  return db.select({ slug: brands.slug, name: brands.name, count: sql<number>`count(*)::int` }).from(vehicles)
    .innerJoin(carVariants, eq(carVariants.id, vehicles.variantId)).innerJoin(carModels, eq(carModels.id, carVariants.modelId)).innerJoin(brands, eq(brands.id, carModels.brandId))
    .where(and(eq(vehicles.status, "published"), isNull(vehicles.deletedAt))).groupBy(brands.slug, brands.name).orderBy(desc(sql`count(*)`));
}
export async function hubList() { return db.select({ id: hubs.id, name: hubs.name, city: hubs.city }).from(hubs).where(eq(hubs.isActive, true)).orderBy(asc(hubs.name)); }
