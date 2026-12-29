import "server-only";
import { asc, desc, eq, isNull, and, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import { signedUrl } from "@/lib/storage";
import type { Ctx } from "@/lib/admin";
import { latestInspection } from "@/modules/inspections/inspections.service";
import { auditLogs, brands, carModels, carVariants, users, vehicleDocuments, vehicleImages, vehicleStatusHistory, vehicles } from "@/db/schema";

/** Full review record for staff: includes owner contact and short-lived links to private documents. */
export async function vehicleReview(id: string) {
  const [v] = await db.select({
    id: vehicles.id, slug: vehicles.slug, brand: brands.name, model: carModels.name, variant: carVariants.name, year: vehicles.manufacturingYear, registrationYear: vehicles.registrationYear, registrationNumber: vehicles.registrationNumber,
    km: vehicles.kmDriven, owners: vehicles.ownershipCount, colour: vehicles.colour, insuranceType: vehicles.insuranceType, insuranceValidUntil: vehicles.insuranceValidUntil, city: vehicles.city, description: vehicles.description,
    expectedPrice: vehicles.expectedPrice, sellingPrice: vehicles.sellingPrice, badge: vehicles.badge, highlight: vehicles.highlight, isFeatured: vehicles.isFeatured, status: vehicles.status, dealerId: vehicles.dealerId,
    ownerName: users.name, ownerEmail: users.email, ownerPhone: users.phone
  }).from(vehicles).innerJoin(carVariants, eq(carVariants.id, vehicles.variantId)).innerJoin(carModels, eq(carModels.id, carVariants.modelId)).innerJoin(brands, eq(brands.id, carModels.brandId)).innerJoin(users, eq(users.id, vehicles.ownerUserId))
    .where(and(eq(vehicles.id, id), isNull(vehicles.deletedAt)));
  if (!v) throw new HttpError(404, "Vehicle not found");
  const [images, docs, history] = await Promise.all([
    db.select({ url: vehicleImages.url, category: vehicleImages.category }).from(vehicleImages).where(eq(vehicleImages.vehicleId, id)).orderBy(asc(vehicleImages.displayOrder)),
    db.select({ id: vehicleDocuments.id, kind: vehicleDocuments.kind, path: vehicleDocuments.storagePath, mime: vehicleDocuments.mimeType, status: vehicleDocuments.status }).from(vehicleDocuments).where(eq(vehicleDocuments.vehicleId, id)),
    db.select({ from: vehicleStatusHistory.fromStatus, to: vehicleStatusHistory.toStatus, note: vehicleStatusHistory.note, at: vehicleStatusHistory.createdAt }).from(vehicleStatusHistory).where(eq(vehicleStatusHistory.vehicleId, id)).orderBy(desc(vehicleStatusHistory.createdAt))]);
  const documents = await Promise.all(docs.map(async ({ path, ...d }) => ({ ...d, url: await signedUrl(path).catch(() => null) })));
  return { ...v, seller: v.dealerId ? "dealer" : "individual", images, documents, history, inspection: await latestInspection(id) };
}
export const adminEditBody = z.object({ sellingPrice: z.coerce.number().int().min(1000).max(1e9).optional(), badge: z.enum(["certified", "certified_plus", "budget"]).nullable().optional(), highlight: z.string().trim().max(120).nullable().optional(), isFeatured: z.boolean().optional() })
  .strict().refine((v) => Object.keys(v).length > 0, "Nothing to update");
export async function editVehicle(id: string, body: unknown, { actor, ip }: Ctx) {
  const p = adminEditBody.parse(body);
  const r = await db.update(vehicles).set({ ...(p.sellingPrice !== undefined && { sellingPrice: String(p.sellingPrice) }), ...(p.badge !== undefined && { badge: p.badge }), ...(p.highlight !== undefined && { highlight: p.highlight || null }), ...(p.isFeatured !== undefined && { isFeatured: p.isFeatured }), updatedAt: new Date() }).where(and(eq(vehicles.id, id), isNull(vehicles.deletedAt))).returning({ id: vehicles.id });
  if (!r.length) throw new HttpError(404, "Vehicle not found");
  await db.insert(auditLogs).values({ actorId: actor.id, action: "vehicle.edited", entity: "vehicle", entityId: id, metadata: JSON.stringify(p), ip });
  return { id, ...p };
}
