import "server-only";
import { and, desc, eq, inArray, isNull, notInArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import { isUniqueViolation } from "@/lib/pg";
import { sendEmail } from "@/lib/email";
import { SITE } from "@/config/site";
import { WEB_ROLES, isStaffRole } from "@/lib/roles";
import type { Ctx, ListQuery } from "@/lib/admin";
import { issueToken } from "@/modules/auth/tokens";
import { auditLogs, roles, userRoles, users } from "@/db/schema";

const ROLE = sql<string>`coalesce((select r.name from user_roles ur join roles r on r.id = ur.role_id where ur.user_id = users.id and r.name not in ('buyer','seller','dealer') order by case r.name when 'super_admin' then 0 when 'admin' then 1 when 'staff' then 2 else 3 end limit 1), 'none')`;
const STAFF_EXISTS = sql`exists (select 1 from user_roles ur join roles r on r.id = ur.role_id where ur.user_id = users.id and r.name not in ('buyer','seller','dealer'))`;
const INVITE_HOURS = 72;
export const staffCreate = z.object({ name: z.string().trim().min(2, "Name is required").max(80), email: z.string().trim().toLowerCase().email("Enter a valid email").max(254), role: z.string().trim().min(2).max(30) });
export const staffPatch = z.object({ role: z.string().trim().min(2).max(30).optional(), resendInvite: z.boolean().optional() }).refine((v) => v.role || v.resendInvite, "Nothing to update");
async function staffRole(name: string) {
  const [r] = await db.select().from(roles).where(eq(roles.name, name)); if (!r) throw new HttpError(422, `Unknown role: ${name}`);
  if (!isStaffRole(r.name) || r.name === "super_admin") throw new HttpError(422, "Choose a staff role (super admin accounts are created by the system)"); return r;
}
async function sendInvite(userId: string, name: string, email: string) {
  const token = await issueToken(db, userId, "invite", INVITE_HOURS * 60);
  await sendEmail({ to: email, subject: "You have been invited to the Carix24 admin panel", text: `Hello ${name},\n\nYou were invited to join the Carix24 team. Set your password with this link (valid for ${INVITE_HOURS} hours):\n\n${SITE.url}/reset-password?token=${token}\n\nCarix24` }).catch((e) => console.error("invite email failed", e));
}
export const staffAdmin = {
  list: async (q: ListQuery) => {
    const w = and(isNull(users.deletedAt), STAFF_EXISTS);
    const [rows, [c]] = await Promise.all([db.select({ id: users.id, name: users.name, email: users.email, role: ROLE, status: users.status }).from(users).where(w).orderBy(desc(users.createdAt)).limit(q.pageSize).offset((q.page - 1) * q.pageSize), db.select({ n: sql<number>`count(*)::int` }).from(users).where(w)]);
    return { rows, total: c.n };
  },
  create: async (body: unknown, { actor, ip }: Ctx) => {
    const b = staffCreate.parse(body), role = await staffRole(b.role);
    try {
      const u = await db.transaction(async (tx) => { const [n] = await tx.insert(users).values({ email: b.email, name: b.name, status: "active" }).returning(); await tx.insert(userRoles).values({ userId: n.id, roleId: role.id }); await tx.insert(auditLogs).values({ actorId: actor.id, action: "staff.invited", entity: "user", entityId: n.id, metadata: JSON.stringify({ role: role.name }), ip }); return n; });
      await sendInvite(u.id, u.name, u.email); return { id: u.id, email: u.email, role: role.name };
    } catch (e) { if (isUniqueViolation(e)) throw new HttpError(409, "An account with that email already exists"); throw e; }
  },
  update: async (id: string, body: unknown, { actor, ip }: Ctx) => {
    const b = staffPatch.parse(body);
    const [t] = await db.select({ id: users.id, name: users.name, email: users.email, role: ROLE, hash: users.passwordHash }).from(users).where(and(eq(users.id, id), isNull(users.deletedAt), STAFF_EXISTS));
    if (!t) throw new HttpError(404, "Staff member not found"); if (t.role === "super_admin") throw new HttpError(409, "A super admin cannot be changed here"); if (t.id === actor.id) throw new HttpError(409, "You cannot change your own role");
    if (b.role) {
      const role = await staffRole(b.role);
      await db.transaction(async (tx) => { const web = await tx.select({ id: roles.id }).from(roles).where(notInArray(roles.name, [...WEB_ROLES])); await tx.delete(userRoles).where(and(eq(userRoles.userId, id), inArray(userRoles.roleId, web.map((w) => w.id)))); await tx.insert(userRoles).values({ userId: id, roleId: role.id }); await tx.insert(auditLogs).values({ actorId: actor.id, action: "staff.role_changed", entity: "user", entityId: id, metadata: JSON.stringify({ role: role.name }), ip }); });
    }
    if (b.resendInvite) { if (t.hash) throw new HttpError(409, "This person has already set a password"); await sendInvite(t.id, t.name, t.email); }
    return { id, ...b };
  }
};
