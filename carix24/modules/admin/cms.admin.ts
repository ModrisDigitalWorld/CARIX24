import "server-only";
import { and, desc, eq, ilike, or, sql, SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import { isUniqueViolation } from "@/lib/pg";
import { like, type Ctx, type ListQuery } from "@/lib/admin";
import { auditLogs, cmsPages, seoMetadata } from "@/db/schema";

/** Routes owned by the application; a CMS page may not use these addresses. */
export const RESERVED_SLUGS = ["buy-cars", "cars", "sell-car", "login", "register", "dashboard", "seller", "dealer", "support", "notifications", "verify-phone", "verify-email", "forgot-password", "reset-password", "used-cars", "used-car-brands", "api", "admin", "sitemap", "robots", "_next"];
const slug = z.string().trim().toLowerCase().min(2, "Slug is too short").max(60).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens").refine((s) => !RESERVED_SLUGS.includes(s), "That address is reserved by the application");
export const cmsBody = z.object({ title: z.string().trim().min(2, "Title is required").max(120), slug, description: z.string().trim().max(200).optional(), content: z.string().trim().min(1, "Content is required").max(20000), status: z.enum(["draft", "published"]).default("draft") });
const cmsPatch = cmsBody.partial().extend({ status: z.enum(["draft", "published"]).optional() }).refine((v) => Object.keys(v).length > 0, "Nothing to update");
const dup = async <T,>(fn: () => Promise<T>, what: string) => { try { return await fn(); } catch (e) { if (isUniqueViolation(e)) throw new HttpError(409, `${what} already exists`); throw e; } };

export const cmsAdmin = {
  list: async (q: ListQuery) => { const w: SQL[] = []; if (q.q) w.push(or(ilike(cmsPages.title, like(q.q)), ilike(cmsPages.slug, like(q.q)))!); if (q.status) w.push(eq(cmsPages.status, q.status));
    const [rows, [c]] = await Promise.all([db.select({ id: cmsPages.id, title: cmsPages.title, slug: cmsPages.slug, status: cmsPages.status, updatedAt: cmsPages.updatedAt }).from(cmsPages).where(and(...w)).orderBy(desc(cmsPages.updatedAt)).limit(q.pageSize).offset((q.page - 1) * q.pageSize), db.select({ n: sql<number>`count(*)::int` }).from(cmsPages).where(and(...w))]);
    return { rows, total: c.n }; },
  get: async (id: string) => { const [p] = await db.select().from(cmsPages).where(eq(cmsPages.id, id)); if (!p) throw new HttpError(404, "Page not found"); return p; },
  create: (body: unknown, { actor, ip }: Ctx) => dup(async () => { const b = cmsBody.parse(body); const [p] = await db.insert(cmsPages).values({ ...b, updatedBy: actor.id }).returning(); await db.insert(auditLogs).values({ actorId: actor.id, action: "cms.created", entity: "cms_page", entityId: p.id, ip }); return p; }, "A page with that address"),
  update: (id: string, body: unknown, { actor, ip }: Ctx) => dup(async () => { const b = cmsPatch.parse(body); const r = await db.update(cmsPages).set({ ...b, updatedBy: actor.id, updatedAt: new Date() }).where(eq(cmsPages.id, id)).returning(); if (!r.length) throw new HttpError(404, "Page not found"); await db.insert(auditLogs).values({ actorId: actor.id, action: b.status ? `cms.${b.status}` : "cms.updated", entity: "cms_page", entityId: id, ip }); return r[0]; }, "A page with that address"),
  remove: async (id: string, { actor, ip }: Ctx) => { const r = await db.delete(cmsPages).where(eq(cmsPages.id, id)).returning({ id: cmsPages.id }); if (!r.length) throw new HttpError(404, "Page not found"); await db.insert(auditLogs).values({ actorId: actor.id, action: "cms.deleted", entity: "cms_page", entityId: id, ip }); }
};

const seoBody = z.object({ path: z.string().trim().max(200).regex(/^\/[A-Za-z0-9\-_\/.]*$/, "Path must start with / and contain only letters, numbers, - _ / ."), metaTitle: z.string().trim().max(70, "Keep titles under 70 characters").optional(), metaDescription: z.string().trim().max(200, "Keep descriptions under 200 characters").optional(), noindex: z.boolean().optional() });
export const seoAdmin = {
  list: async (q: ListQuery) => { const w: SQL[] = q.q ? [ilike(seoMetadata.path, like(q.q))] : [];
    const [rows, [c]] = await Promise.all([db.select({ id: seoMetadata.id, path: seoMetadata.path, metaTitle: seoMetadata.metaTitle, metaDescription: seoMetadata.metaDescription, noindex: seoMetadata.noindex }).from(seoMetadata).where(and(...w)).orderBy(seoMetadata.path).limit(q.pageSize).offset((q.page - 1) * q.pageSize), db.select({ n: sql<number>`count(*)::int` }).from(seoMetadata).where(and(...w))]);
    return { rows, total: c.n }; },
  create: (body: unknown, { actor, ip }: Ctx) => dup(async () => { const b = seoBody.refine((v) => v.metaTitle || v.metaDescription || v.noindex, "Set a title, description or noindex").parse(body); const [r] = await db.insert(seoMetadata).values(b).returning(); await db.insert(auditLogs).values({ actorId: actor.id, action: "seo.created", entity: "seo", entityId: r.id, ip }); return r; }, "An override for that path"),
  update: async (id: string, body: unknown, { actor, ip }: Ctx) => { const b = seoBody.partial().refine((v) => Object.keys(v).length > 0, "Nothing to update").parse(body); const r = await db.update(seoMetadata).set({ ...b, updatedAt: new Date() }).where(eq(seoMetadata.id, id)).returning(); if (!r.length) throw new HttpError(404, "Override not found"); await db.insert(auditLogs).values({ actorId: actor.id, action: "seo.updated", entity: "seo", entityId: id, ip }); return r[0]; },
  remove: async (id: string, { actor, ip }: Ctx) => { const r = await db.delete(seoMetadata).where(eq(seoMetadata.id, id)).returning({ id: seoMetadata.id }); if (!r.length) throw new HttpError(404, "Override not found"); await db.insert(auditLogs).values({ actorId: actor.id, action: "seo.deleted", entity: "seo", entityId: id, ip }); }
};
