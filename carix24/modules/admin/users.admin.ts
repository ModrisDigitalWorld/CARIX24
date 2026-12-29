import "server-only";
import { and, desc, eq, ilike, isNull, or, sql, SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import { like, type Ctx, type ListQuery } from "@/lib/admin";
import { isStaffRole } from "@/lib/roles";
import { auditLogs, users } from "@/db/schema";

const ROLE = sql<string>`coalesce((select r.name from user_roles ur join roles r on r.id = ur.role_id where ur.user_id = users.id order by case r.name when 'super_admin' then 0 when 'admin' then 1 when 'staff' then 2 when 'buyer' then 9 when 'seller' then 9 when 'dealer' then 9 else 3 end limit 1), 'none')`;

export async function listUsers(q: ListQuery) {
  const w: SQL[] = [isNull(users.deletedAt)];
  if (q.q) w.push(or(ilike(users.name, like(q.q)), ilike(users.email, like(q.q)), ilike(users.phone, like(q.q)))!);
  if (q.status) w.push(sql`${users.status}::text = ${q.status}`);
  if (q.role) w.push(sql`exists (select 1 from user_roles ur join roles r on r.id = ur.role_id where ur.user_id = users.id and r.name = ${q.role})`);
  const [rows, [{ n }]] = await Promise.all([
    db.select({ id: users.id, name: users.name, email: users.email, phone: users.phone, role: ROLE, status: users.status, verified: users.isVerified }).from(users).where(and(...w)).orderBy(desc(users.createdAt)).limit(q.pageSize).offset((q.page - 1) * q.pageSize),
    db.select({ n: sql<number>`count(*)::int` }).from(users).where(and(...w))]);
  return { rows, total: n };
}
export const userPatch = z.object({ status: z.enum(["active", "suspended"]).optional(), verified: z.boolean().optional() }).refine((v) => v.status !== undefined || v.verified !== undefined, "Nothing to update");

export async function updateUser(id: string, body: unknown, { actor, ip }: Ctx) {
  const p = userPatch.parse(body);
  return db.transaction(async (tx) => {
    const [t] = await tx.select({ id: users.id, role: ROLE }).from(users).where(and(eq(users.id, id), isNull(users.deletedAt))).for("update");
    if (!t) throw new HttpError(404, "User not found");
    if (t.id === actor.id && p.status === "suspended") throw new HttpError(409, "You cannot suspend your own account");
    if (t.role === "super_admin" && p.status === "suspended") throw new HttpError(409, "A super admin cannot be suspended");
    if (isStaffRole(t.role) && actor.role !== "super_admin") throw new HttpError(403, "Only a super admin can change staff accounts");
    await tx.update(users).set({ ...(p.status && { status: p.status }), ...(p.verified !== undefined && { isVerified: p.verified }), updatedAt: new Date() }).where(eq(users.id, id));
    await tx.insert(auditLogs).values({ actorId: actor.id, action: p.status ? `user.${p.status}` : "user.verified", entity: "user", entityId: id, metadata: JSON.stringify(p), ip });
    return { id, ...p };
  });
}
