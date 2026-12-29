import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import DashboardShell from "@/components/DashboardShell";
import OwnerDashboard from "@/components/OwnerDashboard";
import StatusPill from "@/components/StatusPill";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { dealers } from "@/db/schema";
export const metadata: Metadata = { title: "Dealer dashboard", robots: { index: false } };
export const dynamic = "force-dynamic";
export default async function DealerDashboard({ searchParams }: { searchParams: Promise<{ tab?: string; submitted?: string; edit?: string }> }) {
  const { user } = await requireUser("dealer"), sp = await searchParams; const [d] = await db.select().from(dealers).where(eq(dealers.userId, user.id));
  return <DashboardShell title="Dealer dashboard" user={user}><p className="mt-6 flex items-center gap-2 text-sm">{d?.businessName} · Verification: <StatusPill value={d?.status ?? "pending"} /></p><OwnerDashboard userId={user.id} tab={sp.tab} submitted={!!sp.submitted} editBlocked={sp.edit === "blocked"} dealer /></DashboardShell>;
}
