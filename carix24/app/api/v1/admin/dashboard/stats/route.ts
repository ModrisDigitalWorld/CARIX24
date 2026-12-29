import { desc, eq, isNull, sql } from "drizzle-orm";
import { ok, handle, preflight } from "@/lib/api";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { users, roles, userRoles, vehicles, bookings, purchaseRequests, auditLogs } from "@/db/schema";

export async function GET(req: Request) {
  try {
    await requirePermission(req, "dashboard.read");
    const [[u], roleRows, [v], [b], [p], recent] = await Promise.all([
      db.select({ n: sql<number>`count(*)::int` }).from(users).where(isNull(users.deletedAt)),
      db.select({ name: roles.name, n: sql<number>`count(*)::int` }).from(userRoles).innerJoin(roles, eq(roles.id, userRoles.roleId)).groupBy(roles.name),
      db.select({
        total: sql<number>`count(*)::int`,
        pending: sql<number>`(count(*) filter (where ${vehicles.status} in ('pending','under_review')))::int`,
        approved: sql<number>`(count(*) filter (where ${vehicles.status} in ('approved','published')))::int`,
        rejected: sql<number>`(count(*) filter (where ${vehicles.status} = 'rejected'))::int`
      }).from(vehicles).where(isNull(vehicles.deletedAt)),
      db.select({ n: sql<number>`(count(*) filter (where ${bookings.status} in ('requested','confirmed','rescheduled')))::int` }).from(bookings),
      db.select({ total: sql<number>`count(*)::int`, done: sql<number>`(count(*) filter (where ${purchaseRequests.status} = 'completed'))::int` }).from(purchaseRequests),
      db.select({ id: auditLogs.id, actor: users.name, action: auditLogs.action, createdAt: auditLogs.createdAt }).from(auditLogs).leftJoin(users, eq(users.id, auditLogs.actorId)).orderBy(desc(auditLogs.createdAt)).limit(10)
    ]);
    const by = (r: string) => roleRows.find((x) => x.name === r)?.n ?? 0;
    return ok({
      totalUsers: u.n, totalBuyers: by("buyer"), totalSellers: by("seller"), totalDealers: by("dealer"),
      totalVehicles: v.total, pendingApprovals: v.pending, approvedVehicles: v.approved, rejectedListings: v.rejected,
      activeBookings: b.n, purchaseRequests: p.total, completedTransactions: p.done,
      recentActivity: recent.map((r) => ({ id: r.id, actor: r.actor ?? "System", action: r.action, createdAt: r.createdAt.toISOString() }))
    }, "Stats fetched");
  } catch (e) { return handle(e); }
}
export const OPTIONS = preflight;
