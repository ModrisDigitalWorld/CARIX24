import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import { isUniqueViolation } from "@/lib/pg";
import { SYSTEM_ROLES, WEB_ROLES } from "@/lib/roles";
import type { Ctx, ListQuery } from "@/lib/admin";
import { auditLogs, permissions, rolePermissions, roles, userRoles } from "@/db/schema";

const IMMUTABLE = ["super_admin", ...WEB_ROLES] as string[];
const keys = z.array(z.string().min(1).max(60)).max(100);
export const roleCreate = z.object({ name: z.string().trim().regex(/^[a-z][a-z0-9_]{2,29}$/, "Use 3-30 lowercase letters, numbers or underscores, starting with a letter"), permissions: keys.default([]) });
async function checkKeys(tx: Pick<typeof db, "select">, wanted: string[], actor: Ctx["actor"]) {
  const uniq = [...new Set(wanted)]; const found = uniq.length ? await tx.select().from(permissions).where(inArray(permissions.key, uniq)) : [];
  if (found.length !== uniq.length) throw new HttpError(422, `Unknown permission: ${uniq.find((k) => !found.some((f) => f.key === k))}`);
  if (uniq.includes("roles.manage") && actor.role !== "super_admin") throw new HttpError(403, "Only a super admin can grant roles.manage");
  return found;
}
export const rolesAdmin = {
  list: async (q: ListQuery) => {
    const rows = await db.select({ id: roles.id, name: roles.name, permissionCount: sql<number>`(select count(*) from role_permissions rp where rp.role_id = roles.id)::int`, users: sql<number>`(select count(*) from user_roles ur where ur.role_id = roles.id)::int` }).from(roles).orderBy(asc(roles.name));
    const f = q.q ? rows.filter((r) => r.name.includes(q.q!.toLowerCase())) : rows; return { rows: f.slice((q.page - 1) * q.pageSize, q.page * q.pageSize), total: f.length };
  },
  get: async (id: string) => {
    const [r] = await db.select().from(roles).where(eq(roles.id, id)); if (!r) throw new HttpError(404, "Role not found");
    const [mine, all] = await Promise.all([db.select({ key: permissions.key }).from(rolePermissions).innerJoin(permissions, eq(permissions.id, rolePermissions.permissionId)).where(eq(rolePermissions.roleId, id)), db.select({ key: permissions.key }).from(permissions).orderBy(asc(permissions.key))]);
    return { id: r.id, name: r.name, editable: !IMMUTABLE.includes(r.name), custom: !(SYSTEM_ROLES as readonly string[]).includes(r.name), permissions: mine.map((m) => m.key).sort(), allPermissions: all.map((a) => a.key) };
  },
  create: async (body: unknown, { actor, ip }: Ctx) => {
    const b = roleCreate.parse(body); if ((SYSTEM_ROLES as readonly string[]).includes(b.name)) throw new HttpError(409, "That name is reserved");
    try { return await db.transaction(async (tx) => { const found = await checkKeys(tx, b.permissions, actor); const [r] = await tx.insert(roles).values({ name: b.name }).returning(); if (found.length) await tx.insert(rolePermissions).values(found.map((p) => ({ roleId: r.id, permissionId: p.id }))); await tx.insert(auditLogs).values({ actorId: actor.id, action: "role.created", entity: "role", entityId: r.id, ip }); return r; }); }
    catch (e) { if (isUniqueViolation(e)) throw new HttpError(409, "A role with that name already exists"); throw e; }
  },
  update: (id: string, body: unknown, { actor, ip }: Ctx) => {
    const b = z.object({ permissions: keys }).parse(body);
    return db.transaction(async (tx) => {
      const [r] = await tx.select().from(roles).where(eq(roles.id, id)).for("update"); if (!r) throw new HttpError(404, "Role not found");
      if (IMMUTABLE.includes(r.name)) throw new HttpError(409, `The ${r.name.replace("_", " ")} role cannot be edited`);
      const found = await checkKeys(tx, b.permissions, actor);
      await tx.delete(rolePermissions).where(eq(rolePermissions.roleId, id)); if (found.length) await tx.insert(rolePermissions).values(found.map((p) => ({ roleId: id, permissionId: p.id })));
      await tx.insert(auditLogs).values({ actorId: actor.id, action: "role.permissions_changed", entity: "role", entityId: id, metadata: JSON.stringify({ permissions: found.map((f) => f.key) }), ip });
      return { id, permissions: found.map((f) => f.key).sort() };
    });
  },
  remove: async (id: string, { actor, ip }: Ctx) => {
    const [r] = await db.select().from(roles).where(eq(roles.id, id)); if (!r) throw new HttpError(404, "Role not found");
    if ((SYSTEM_ROLES as readonly string[]).includes(r.name)) throw new HttpError(409, "Built-in roles cannot be deleted");
    if (await db.$count(userRoles, eq(userRoles.roleId, id))) throw new HttpError(409, "This role is assigned to users. Reassign them first.");
    await db.delete(roles).where(eq(roles.id, id)); await db.insert(auditLogs).values({ actorId: actor.id, action: "role.deleted", entity: "role", entityId: id, ip });
  }
};
