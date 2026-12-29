import "server-only";
import type { Ctx, ListQuery } from "@/lib/admin";
import { listUsers, updateUser } from "./users.admin";
import { listBookings, updateBooking } from "./bookings.admin";
import { listPurchases, updatePurchase } from "./purchases.admin";
import { brandsAdmin, hubsAdmin, modelsAdmin, variantsAdmin } from "./catalog.admin";
import { ticketsAdmin } from "./support.admin";
import { cmsAdmin, seoAdmin } from "./cms.admin";
import { rolesAdmin } from "./roles.admin";
import { staffAdmin } from "./staff.admin";
import { broadcastAdmin } from "./broadcast.admin";
import { createInspection } from "@/modules/inspections/inspections.service";
import { db } from "@/lib/db";
import { desc, eq, sql } from "drizzle-orm";
import { brands, carModels, carVariants, inspections, users, vehicles } from "@/db/schema";
import { auditAdmin, dealersAdmin, sellersAdmin } from "./verification.admin";

export interface Handler {
  read: string; write?: string; list: (q: ListQuery) => Promise<{ rows: unknown[]; total: number }>;
  get?: (id: string) => Promise<unknown>;
  create?: (b: unknown, c: Ctx) => Promise<unknown>; update?: (id: string, b: unknown, c: Ctx) => Promise<unknown>; remove?: (id: string, c: Ctx) => Promise<void>;
}
/** Maps /api/v1/admin/<resource> to its handlers and the permissions required. Unlisted resources return 404. */
const support = ticketsAdmin("support"), complaints = ticketsAdmin("complaint");
const inspectionList = async (q: ListQuery) => {
  const [rows, [c]] = await Promise.all([
    db.select({ id: inspections.id, year: vehicles.manufacturingYear, brand: brands.name, model: carModels.name, variant: carVariants.name, inspector: users.name, score: inspections.score, createdAt: inspections.createdAt }).from(inspections).innerJoin(vehicles, eq(vehicles.id, inspections.vehicleId)).innerJoin(carVariants, eq(carVariants.id, vehicles.variantId)).innerJoin(carModels, eq(carModels.id, carVariants.modelId)).innerJoin(brands, eq(brands.id, carModels.brandId)).innerJoin(users, eq(users.id, inspections.inspectorId)).orderBy(desc(inspections.createdAt)).limit(q.pageSize).offset((q.page - 1) * q.pageSize),
    db.select({ n: sql<number>`count(*)::int` }).from(inspections)]);
  return { total: c.n, rows: rows.map((r) => ({ id: r.id, vehicle: `${r.year} ${r.brand} ${r.model} ${r.variant}`, inspector: r.inspector, score: `${r.score}%`, status: "completed" })) };
};
export const registry: Record<string, Handler> = {
  inspections: { read: "inspections.manage", write: "inspections.manage", list: inspectionList, create: createInspection },
  cms: { read: "cms.manage", write: "cms.manage", list: cmsAdmin.list, get: cmsAdmin.get, create: cmsAdmin.create, update: cmsAdmin.update, remove: cmsAdmin.remove },
  "cms-pages": { read: "cms.manage", write: "cms.manage", list: cmsAdmin.list, get: cmsAdmin.get, create: cmsAdmin.create, update: cmsAdmin.update, remove: cmsAdmin.remove },
  seo: { read: "cms.manage", write: "cms.manage", list: seoAdmin.list, create: seoAdmin.create, update: seoAdmin.update, remove: seoAdmin.remove },
  roles: { read: "roles.manage", write: "roles.manage", list: rolesAdmin.list, get: rolesAdmin.get, create: rolesAdmin.create, update: rolesAdmin.update, remove: rolesAdmin.remove },
  staff: { read: "roles.manage", write: "roles.manage", list: staffAdmin.list, create: staffAdmin.create, update: staffAdmin.update },
  notifications: { read: "notifications.manage", write: "notifications.manage", list: broadcastAdmin.list, create: broadcastAdmin.create },
  tickets: { read: "support.manage", write: "support.manage", list: support.list, get: support.get, update: support.update },
  complaints: { read: "support.manage", write: "support.manage", list: complaints.list, get: complaints.get, update: complaints.update },
  users: { read: "users.read", write: "users.update", list: listUsers, update: updateUser },
  bookings: { read: "bookings.read", write: "bookings.update", list: listBookings, update: updateBooking },
  "purchase-requests": { read: "purchases.read", write: "purchases.update", list: listPurchases, update: updatePurchase },
  brands: { read: "catalog.manage", write: "catalog.manage", list: brandsAdmin.list, create: brandsAdmin.create, update: brandsAdmin.update, remove: brandsAdmin.remove },
  models: { read: "catalog.manage", write: "catalog.manage", list: modelsAdmin.list, create: modelsAdmin.create, remove: modelsAdmin.remove },
  variants: { read: "catalog.manage", write: "catalog.manage", list: variantsAdmin.list, create: variantsAdmin.create, remove: variantsAdmin.remove },
  hubs: { read: "catalog.manage", write: "catalog.manage", list: hubsAdmin.list, create: hubsAdmin.create, remove: hubsAdmin.remove },
  dealers: { read: "dealers.verify", write: "dealers.verify", list: dealersAdmin.list, update: dealersAdmin.update },
  sellers: { read: "sellers.verify", write: "sellers.verify", list: sellersAdmin.list, update: sellersAdmin.update },
  "audit-logs": { read: "audit.read", list: auditAdmin.list }
};
