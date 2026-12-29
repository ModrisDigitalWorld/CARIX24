import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import DashboardShell from "@/components/DashboardShell";
import OwnerDashboard from "@/components/OwnerDashboard";
import StatusPill from "@/components/StatusPill";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { sellers } from "@/db/schema";
export const metadata: Metadata = { title: "Seller dashboard", robots: { index: false } };
export const dynamic = "force-dynamic";
export default async function SellerDashboard({ searchParams }: { searchParams: Promise<{ tab?: string; submitted?: string; edit?: string }> }) {
  const { user } = await requireUser("seller"), sp = await searchParams; const [s] = await db.select().from(sellers).where(eq(sellers.userId, user.id));
  return <DashboardShell title="Seller dashboard" user={user}><p className="mt-6 flex items-center gap-2 text-sm">Seller verification: <StatusPill value={s?.status ?? "pending"} /></p><OwnerDashboard userId={user.id} tab={sp.tab} submitted={!!sp.submitted} editBlocked={sp.edit === "blocked"} /></DashboardShell>;
}
