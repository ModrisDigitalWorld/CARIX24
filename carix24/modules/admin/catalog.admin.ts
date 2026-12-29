// import "server-only";
// import { and, asc, desc, eq, ilike, sql, SQL } from "drizzle-orm";
// import { z } from "zod";
// import { db } from "@/lib/db";
// import { HttpError } from "@/lib/api";
// import { isForeignKeyViolation, isUniqueViolation } from "@/lib/pg";
// import { slugify } from "@/lib/slug";
// import { like, type Ctx, type ListQuery } from "@/lib/admin";
// import { BODY_TYPES, FUELS, TRANSMISSIONS } from "@/config/site";
// import { auditLogs, brands, carModels, carVariants, hubs } from "@/db/schema";

// const name = z.string().trim().min(1, "Name is required").max(80);
// const page = <T,>(q: ListQuery, rows: Promise<T[]>, count: Promise<{ n: number }[]>) => Promise.all([rows, count]).then(([r, [c]]) => ({ rows: r, total: c.n }));
// const N = sql<number>`count(*)::int`;
// async function guard<T>(fn: () => Promise<T>) {
//   try { return await fn(); } catch (e) {
//     if (isUniqueViolation(e)) throw new HttpError(409, "That entry already exists"); if (isForeignKeyViolation(e)) throw new HttpError(409, "This entry is in use and cannot be deleted"); throw e;
//   }
// }
// const audit = (c: Ctx, action: string, entity: string, entityId?: string) => db.insert(auditLogs).values({ actorId: c.actor.id, action, entity, entityId, ip: c.ip });

// export const brandsAdmin = {
//   list: (q: ListQuery) => { const w: SQL[] = q.q ? [ilike(brands.name, like(q.q))] : []; return page(q, db.select({ id: brands.id, name: brands.name, slug: brands.slug, status: sql<string>`case when ${brands.isActive} then 'active' else 'inactive' end` }).from(brands).where(and(...w)).orderBy(asc(brands.name)).limit(q.pageSize).offset((q.page - 1) * q.pageSize), db.select({ n: N }).from(brands).where(and(...w))); },
//   create: (body: unknown, c: Ctx) => guard(async () => { const b = z.object({ name, slug: z.string().trim().max(80).optional() }).parse(body); const [r] = await db.insert(brands).values({ name: b.name, slug: slugify(b.slug || b.name) }).returning(); await audit(c, "brand.created", "brand", r.id); return r; }),
//   update: (id: string, body: unknown, c: Ctx) => guard(async () => { const b = z.object({ isActive: z.boolean() }).parse(body); const r = await db.update(brands).set({ isActive: b.isActive }).where(eq(brands.id, id)).returning({ id: brands.id }); if (!r.length) throw new HttpError(404, "Brand not found"); await audit(c, "brand.updated", "brand", id); return { id }; }),
//   remove: (id: string, c: Ctx) => guard(async () => { const r = await db.delete(brands).where(eq(brands.id, id)).returning({ id: brands.id }); if (!r.length) throw new HttpError(404, "Brand not found"); await audit(c, "brand.deleted", "brand", id); })
// };
// export const modelsAdmin = {
//   list: (q: ListQuery) => { const w: SQL[] = q.q ? [ilike(carModels.name, like(q.q))] : []; return page(q, db.select({ id: carModels.id, name: carModels.name, brand: brands.name, bodyType: carModels.bodyType }).from(carModels).innerJoin(brands, eq(brands.id, carModels.brandId)).where(and(...w)).orderBy(asc(brands.name), asc(carModels.name)).limit(q.pageSize).offset((q.page - 1) * q.pageSize), db.select({ n: N }).from(carModels).where(and(...w))); },
//   create: (body: unknown, c: Ctx) => guard(async () => { const b = z.object({ name, brandId: z.string().uuid("Enter a valid brand id"), bodyType: z.enum(BODY_TYPES, { errorMap: () => ({ message: `Body type must be one of ${BODY_TYPES.join(", ")}` }) }) }).parse(body); const [r] = await db.insert(carModels).values({ ...b, slug: slugify(b.name) }).returning(); await audit(c, "model.created", "model", r.id); return r; }),
//   remove: (id: string, c: Ctx) => guard(async () => { const r = await db.delete(carModels).where(eq(carModels.id, id)).returning({ id: carModels.id }); if (!r.length) throw new HttpError(404, "Model not found"); await audit(c, "model.deleted", "model", id); })
// };
// export const variantsAdmin = {
//   list: (q: ListQuery) => { const w: SQL[] = q.q ? [ilike(carVariants.name, like(q.q))] : []; return page(q, db.select({ id: carVariants.id, name: carVariants.name, model: carModels.name, fuel: carVariants.fuelType, transmission: carVariants.transmission }).from(carVariants).innerJoin(carModels, eq(carModels.id, carVariants.modelId)).where(and(...w)).orderBy(asc(carModels.name), asc(carVariants.name)).limit(q.pageSize).offset((q.page - 1) * q.pageSize), db.select({ n: N }).from(carVariants).where(and(...w))); },
//   create: (body: unknown, c: Ctx) => guard(async () => { const b = z.object({ name, modelId: z.string().uuid("Enter a valid model id"), fuelType: z.enum(FUELS, { errorMap: () => ({ message: `Fuel must be one of ${FUELS.join(", ")}` }) }), transmission: z.enum(TRANSMISSIONS, { errorMap: () => ({ message: "Transmission must be automatic or manual" }) }), engineCc: z.coerce.number().int().min(50).max(10000).optional(), seats: z.coerce.number().int().min(2).max(15).optional() }).parse(body); const [r] = await db.insert(carVariants).values(b).returning(); await audit(c, "variant.created", "variant", r.id); return r; }),
//   remove: (id: string, c: Ctx) => guard(async () => { const r = await db.delete(carVariants).where(eq(carVariants.id, id)).returning({ id: carVariants.id }); if (!r.length) throw new HttpError(404, "Variant not found"); await audit(c, "variant.deleted", "variant", id); })
// };
// export const hubsAdmin = {
//   list: (q: ListQuery) => { const w: SQL[] = q.q ? [ilike(hubs.name, like(q.q))] : []; return page(q, db.select({ id: hubs.id, name: hubs.name, city: hubs.city, address: hubs.address, status: sql<string>`case when ${hubs.isActive} then 'active' else 'inactive' end` }).from(hubs).where(and(...w)).orderBy(asc(hubs.city), asc(hubs.name)).limit(q.pageSize).offset((q.page - 1) * q.pageSize), db.select({ n: N }).from(hubs).where(and(...w))); },
//   create: (body: unknown, c: Ctx) => guard(async () => { const b = z.object({ name, city: z.string().trim().min(1).max(60), address: z.string().trim().max(200).optional() }).parse(body); const [r] = await db.insert(hubs).values(b).returning(); await audit(c, "hub.created", "hub", r.id); return r; }),
//   remove: (id: string, c: Ctx) => guard(async () => { const r = await db.delete(hubs).where(eq(hubs.id, id)).returning({ id: hubs.id }); if (!r.length) throw new HttpError(404, "Hub not found"); await audit(c, "hub.deleted", "hub", id); })
// };



import "server-only";
import { and, asc, eq, ilike, sql, SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import { isForeignKeyViolation, isUniqueViolation } from "@/lib/pg";
import { slugify } from "@/lib/slug";
import { like, type Ctx, type ListQuery } from "@/lib/admin";
import { BODY_TYPES, FUELS, TRANSMISSIONS } from "@/config/site";
import { auditLogs, brands, carModels, carVariants, hubs } from "@/db/schema";

const name = z.string().trim().min(1, "Name is required").max(80);
const page = <T,>(q: ListQuery, rows: Promise<T[]>, count: Promise<{ n: number }[]>) =>
  Promise.all([rows, count]).then(([r, [c]]) => ({ rows: r, total: c.n }));
const N = sql<number>`count(*)::int`;

async function guard<T>(fn: () => Promise<T>) {
  try {
    return await fn();
  } catch (e) {
    if (isUniqueViolation(e)) throw new HttpError(409, "That entry already exists");
    if (isForeignKeyViolation(e)) throw new HttpError(409, "This entry is in use and cannot be deleted");
    throw e;
  }
}

const audit = (c: Ctx, action: string, entity: string, entityId?: string) =>
  db.insert(auditLogs).values({ actorId: c.actor.id, action, entity, entityId, ip: c.ip });

export const brandsAdmin = {
  list: (q: ListQuery) => {
    const w: SQL[] = q.q ? [ilike(brands.name, like(q.q))] : [];
    return page(
      q,
      db
        .select({
          id: brands.id,
          name: brands.name,
          slug: brands.slug,
          status: sql<string>`case when ${brands.isActive} then 'active' else 'inactive' end`,
        })
        .from(brands)
        .where(and(...w))
        .orderBy(asc(brands.name))
        .limit(q.pageSize)
        .offset((q.page - 1) * q.pageSize),
      db.select({ n: N }).from(brands).where(and(...w))
    );
  },
  create: (body: unknown, c: Ctx) =>
    guard(async () => {
      const b = z.object({ name, slug: z.string().trim().max(80).optional() }).parse(body);
      const [r] = await db
        .insert(brands)
        .values({ name: b.name, slug: slugify(b.slug || b.name) })
        .returning();
      await audit(c, "brand.created", "brand", r.id);
      return r;
    }),
  update: (id: string, body: unknown, c: Ctx) =>
    guard(async () => {
      const b = z.object({ isActive: z.boolean() }).parse(body);
      const r = await db
        .update(brands)
        .set({ isActive: b.isActive })
        .where(eq(brands.id, id))
        .returning({ id: brands.id });
      if (!r.length) throw new HttpError(404, "Brand not found");
      await audit(c, "brand.updated", "brand", id);
      return { id };
    }),
  remove: (id: string, c: Ctx) =>
    guard(async () => {
      const r = await db.delete(brands).where(eq(brands.id, id)).returning({ id: brands.id });
      if (!r.length) throw new HttpError(404, "Brand not found");
      await audit(c, "brand.deleted", "brand", id);
    }),
};

export const modelsAdmin = {
  list: (q: ListQuery) => {
    const w: SQL[] = q.q ? [ilike(carModels.name, like(q.q))] : [];
    return page(
      q,
      db
        .select({
          id: carModels.id,
          name: carModels.name,
          brand: brands.name,
          bodyType: carModels.bodyType,
        })
        .from(carModels)
        .innerJoin(brands, eq(brands.id, carModels.brandId))
        .where(and(...w))
        .orderBy(asc(brands.name), asc(carModels.name))
        .limit(q.pageSize)
        .offset((q.page - 1) * q.pageSize),
      db.select({ n: N }).from(carModels).where(and(...w))
    );
  },
  create: (body: unknown, c: Ctx) =>
    guard(async () => {
      const b = z
        .object({
          name,
          brandId: z.string().uuid("Enter a valid brand id"),
          bodyType: z.enum(BODY_TYPES, {
            error: `Body type must be one of ${BODY_TYPES.join(", ")}`,
          }),
        })
        .parse(body);
      const [r] = await db
        .insert(carModels)
        .values({ ...b, slug: slugify(b.name) })
        .returning();
      await audit(c, "model.created", "model", r.id);
      return r;
    }),
  remove: (id: string, c: Ctx) =>
    guard(async () => {
      const r = await db.delete(carModels).where(eq(carModels.id, id)).returning({ id: carModels.id });
      if (!r.length) throw new HttpError(404, "Model not found");
      await audit(c, "model.deleted", "model", id);
    }),
};

export const variantsAdmin = {
  list: (q: ListQuery) => {
    const w: SQL[] = q.q ? [ilike(carVariants.name, like(q.q))] : [];
    return page(
      q,
      db
        .select({
          id: carVariants.id,
          name: carVariants.name,
          model: carModels.name,
          fuel: carVariants.fuelType,
          transmission: carVariants.transmission,
        })
        .from(carVariants)
        .innerJoin(carModels, eq(carModels.id, carVariants.modelId))
        .where(and(...w))
        .orderBy(asc(carModels.name), asc(carVariants.name))
        .limit(q.pageSize)
        .offset((q.page - 1) * q.pageSize),
      db.select({ n: N }).from(carVariants).where(and(...w))
    );
  },
  create: (body: unknown, c: Ctx) =>
    guard(async () => {
      const b = z
        .object({
          name,
          modelId: z.string().uuid("Enter a valid model id"),
          fuelType: z.enum(FUELS, {
            error: `Fuel must be one of ${FUELS.join(", ")}`,
          }),
          transmission: z.enum(TRANSMISSIONS, {
            error: "Transmission must be automatic or manual",
          }),
          engineCc: z.coerce.number().int().min(50).max(10000).optional(),
          seats: z.coerce.number().int().min(2).max(15).optional(),
        })
        .parse(body);
      const [r] = await db.insert(carVariants).values(b).returning();
      await audit(c, "variant.created", "variant", r.id);
      return r;
    }),
  remove: (id: string, c: Ctx) =>
    guard(async () => {
      const r = await db.delete(carVariants).where(eq(carVariants.id, id)).returning({ id: carVariants.id });
      if (!r.length) throw new HttpError(404, "Variant not found");
      await audit(c, "variant.deleted", "variant", id);
    }),
};

export const hubsAdmin = {
  list: (q: ListQuery) => {
    const w: SQL[] = q.q ? [ilike(hubs.name, like(q.q))] : [];
    return page(
      q,
      db
        .select({
          id: hubs.id,
          name: hubs.name,
          city: hubs.city,
          address: hubs.address,
          status: sql<string>`case when ${hubs.isActive} then 'active' else 'inactive' end`,
        })
        .from(hubs)
        .where(and(...w))
        .orderBy(asc(hubs.city), asc(hubs.name))
        .limit(q.pageSize)
        .offset((q.page - 1) * q.pageSize),
      db.select({ n: N }).from(hubs).where(and(...w))
    );
  },
  create: (body: unknown, c: Ctx) =>
    guard(async () => {
      const b = z
        .object({
          name,
          city: z.string().trim().min(1).max(60),
          address: z.string().trim().max(200).optional(),
        })
        .parse(body);
      const [r] = await db.insert(hubs).values(b).returning();
      await audit(c, "hub.created", "hub", r.id);
      return r;
    }),
  remove: (id: string, c: Ctx) =>
    guard(async () => {
      const r = await db.delete(hubs).where(eq(hubs.id, id)).returning({ id: hubs.id });
      if (!r.length) throw new HttpError(404, "Hub not found");
      await audit(c, "hub.deleted", "hub", id);
    }),
};