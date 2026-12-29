import type { Metadata } from "next";
import Link from "next/link";
import { and, eq, inArray } from "drizzle-orm";
import DashboardShell from "@/components/DashboardShell";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { bookings, favorites, purchaseRequests } from "@/db/schema";
export const metadata: Metadata = { title: "My dashboard", robots: { index: false } };
export const dynamic = "force-dynamic";
export default async function BuyerDashboard() {
  const { user } = await requireUser();
  const [fav, bk, pr] = await Promise.all([
    db.$count(favorites, eq(favorites.userId, user.id)),
    db.$count(bookings, and(eq(bookings.buyerId, user.id), inArray(bookings.status, ["requested", "confirmed", "rescheduled"]))),
    db.$count(purchaseRequests, and(eq(purchaseRequests.buyerId, user.id), inArray(purchaseRequests.status, ["new", "assigned", "in_progress"])))]);
  const cards: [string, number, string][] = [["Saved cars", fav, "/dashboard/favorites"], ["Open test drives", bk, "/dashboard/bookings"], ["Open purchase requests", pr, "/dashboard/requests"]];
  return (<DashboardShell title="My dashboard" user={user}><div className="mt-6 grid gap-4 sm:grid-cols-3">{cards.map(([l, n, h]) => <Link key={l} href={h} className="rounded-2xl border bg-white p-5 hover:shadow-md"><div className="text-3xl font-bold">{n}</div><div className="text-sm text-slate-600">{l}</div></Link>)}</div></DashboardShell>);
}
