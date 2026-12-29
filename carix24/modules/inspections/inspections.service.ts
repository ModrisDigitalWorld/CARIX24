import "server-only";
import { asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import type { Ctx } from "@/lib/admin";
import { auditLogs, inspectionItems, inspections, vehicles } from "@/db/schema";
import { RESULTS, groupBySection, scoreOf } from "./inspections.rules";

export const inspectionBody = z.object({
  vehicleId: z.string().uuid("Invalid vehicle"), summary: z.string().trim().max(1000).optional(),
  items: z.array(z.object({ section: z.string().trim().min(1).max(40), name: z.string().trim().min(1).max(60), result: z.enum(RESULTS), note: z.string().trim().max(200).optional() })).min(3, "Add at least 3 checks").max(60)
});
export async function createInspection(body: unknown, { actor, ip }: Ctx) {
  const b = inspectionBody.parse(body), score = scoreOf(b.items);
  return db.transaction(async (tx) => {
    const [v] = await tx.select({ id: vehicles.id, deleted: vehicles.deletedAt }).from(vehicles).where(eq(vehicles.id, b.vehicleId));
    if (!v || v.deleted) throw new HttpError(404, "Vehicle not found");
    const [i] = await tx.insert(inspections).values({ vehicleId: b.vehicleId, inspectorId: actor.id, score, summary: b.summary || null }).returning();
    await tx.insert(inspectionItems).values(b.items.map((x) => ({ inspectionId: i.id, section: x.section, name: x.name, result: x.result, note: x.note || null })));
    await tx.insert(auditLogs).values({ actorId: actor.id, action: "inspection.created", entity: "vehicle", entityId: b.vehicleId, metadata: JSON.stringify({ score }), ip });
    return { id: i.id, score };
  });
}
/** Latest inspection for a vehicle, grouped by section. Does not include the inspector's identity. */
export async function latestInspection(vehicleId: string) {
  const [i] = await db.select().from(inspections).where(eq(inspections.vehicleId, vehicleId)).orderBy(desc(inspections.createdAt)).limit(1);
  if (!i) return null;
  const items = await db.select({ section: inspectionItems.section, name: inspectionItems.name, result: inspectionItems.result, note: inspectionItems.note }).from(inspectionItems).where(eq(inspectionItems.inspectionId, i.id)).orderBy(asc(inspectionItems.section), asc(inspectionItems.name));
  return { id: i.id, score: i.score, summary: i.summary, createdAt: i.createdAt, sections: groupBySection(items) };
}
