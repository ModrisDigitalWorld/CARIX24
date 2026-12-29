import "server-only";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import type { Ctx, ListQuery } from "@/lib/admin";
import { auditLogs, dealers, sellers, users } from "@/db/schema";

const body = z.object({ status: z.enum(["verified", "rejected", "pending"]) });
export const dealersAdmin = {
  list: async (q: ListQuery) => { const [rows, [c]] = await Promise.all([db.select({ id: dealers.id, business: dealers.businessName, gst: dealers.gstNumber, city: dealers.city, status: dealers.status }).from(dealers).orderBy(desc(dealers.createdAt)).limit(q.pageSize).offset((q.page - 1) * q.pageSize), db.select({ n: sql<number>`count(*)::int` }).from(dealers)]); return { rows, total: c.n }; },
  update: async (id: string, b: unknown, c: Ctx) => { const { status } = body.parse(b); const r = await db.update(dealers).set({ status }).where(eq(dealers.id, id)).returning({ id: dealers.id, userId: dealers.userId }); if (!r.length) throw new HttpError(404, "Dealer not found"); if (status === "verified") await db.update(users).set({ isVerified: true }).where(eq(users.id, r[0].userId)); await db.insert(auditLogs).values({ actorId: c.actor.id, action: `dealer.${status}`, entity: "dealer", entityId: id, ip: c.ip }); return { id, status }; }
};
export const sellersAdmin = {
  list: async (q: ListQuery) => { const [rows, [c]] = await Promise.all([db.select({ id: sellers.id, name: users.name, city: sellers.city, status: sellers.status }).from(sellers).innerJoin(users, eq(users.id, sellers.userId)).orderBy(desc(sellers.createdAt)).limit(q.pageSize).offset((q.page - 1) * q.pageSize), db.select({ n: sql<number>`count(*)::int` }).from(sellers)]); return { rows, total: c.n }; },
  update: async (id: string, b: unknown, c: Ctx) => { const { status } = body.parse(b); const r = await db.update(sellers).set({ status }).where(eq(sellers.id, id)).returning({ id: sellers.id, userId: sellers.userId }); if (!r.length) throw new HttpError(404, "Seller not found"); if (status === "verified") await db.update(users).set({ isVerified: true }).where(eq(users.id, r[0].userId)); await db.insert(auditLogs).values({ actorId: c.actor.id, action: `seller.${status}`, entity: "seller", entityId: id, ip: c.ip }); return { id, status }; }
};
export const auditAdmin = { list: async (q: ListQuery) => { const [rows, [c]] = await Promise.all([db.select({ id: auditLogs.id, actor: sql<string>`coalesce(${users.name}, 'System')`, action: auditLogs.action, entity: auditLogs.entity, createdAt: auditLogs.createdAt }).from(auditLogs).leftJoin(users, eq(users.id, auditLogs.actorId)).orderBy(desc(auditLogs.createdAt)).limit(q.pageSize).offset((q.page - 1) * q.pageSize), db.select({ n: sql<number>`count(*)::int` }).from(auditLogs)]); return { rows: rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })), total: c.n }; } };
