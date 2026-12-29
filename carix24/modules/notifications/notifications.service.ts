import "server-only";
import { and, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { SITE } from "@/config/site";
import { notifications, permissions, rolePermissions, roles, userRoles, users } from "@/db/schema";

export interface Note { userId: string; title: string; body: string; link?: string; email?: boolean }
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Db = typeof db | Tx;

export async function notify(dbx: Db, notes: Note[]) {
  if (notes.length) await dbx.insert(notifications).values(notes.map((n) => ({ userId: n.userId, title: n.title, body: n.body, link: n.link })));
}
/** Active staff who hold a permission (super admins always qualify). */
export async function staffWith(dbx: Db, permission: string): Promise<string[]> {
  const rows = await dbx.select({ id: users.id }).from(users).innerJoin(userRoles, eq(userRoles.userId, users.id)).innerJoin(roles, eq(roles.id, userRoles.roleId))
    .leftJoin(rolePermissions, eq(rolePermissions.roleId, roles.id)).leftJoin(permissions, eq(permissions.id, rolePermissions.permissionId))
    .where(and(eq(users.status, "active"), isNull(users.deletedAt), or(eq(roles.name, "super_admin"), eq(permissions.key, permission))));
  return [...new Set(rows.map((r) => r.id))];
}
/** Best-effort email after the database work has committed. Failures are logged, never raised. */
export function emailNotes(notes: Note[]) {
  const wanted = notes.filter((n) => n.email); if (!wanted.length) return;
  void (async () => {
    const rows = await db.select({ id: users.id, email: users.email, name: users.name }).from(users).where(inArray(users.id, [...new Set(wanted.map((n) => n.userId))]));
    for (const n of wanted) { const u = rows.find((r) => r.id === n.userId); if (!u) continue;
      await sendEmail({ to: u.email, subject: n.title, text: `Hello ${u.name},\n\n${n.body}${n.link ? `\n\n${SITE.url}${n.link}` : ""}\n\nCarix24` }).catch((e) => console.error("email failed", e)); }
  })().catch((e) => console.error("email batch failed", e));
}
/** db.transaction that also stores notifications atomically with the change, and emails them only after commit. */
export async function withNotes<T>(fn: (tx: Tx, push: (...n: Note[]) => void) => Promise<T>): Promise<T> {
  const notes: Note[] = [];
  const out = await db.transaction(async (tx) => { const r = await fn(tx, (...n) => void notes.push(...n)); await notify(tx, notes); return r; });
  emailNotes(notes); return out;
}
export const listNotifications = (userId: string, limit = 50) => db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(limit);
export const unreadCount = (userId: string) => db.$count(notifications, and(eq(notifications.userId, userId), isNull(notifications.readAt)));
export async function markRead(userId: string, id: string) { await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.id, id), eq(notifications.userId, userId), isNull(notifications.readAt))); }
export async function markAllRead(userId: string) { await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, userId), isNull(notifications.readAt))); }
