import { useStatsQuery } from "../store/api";
const cards: [string, string][] = [
  ["totalUsers", "Total users"], ["totalBuyers", "Buyers"], ["totalSellers", "Sellers"], ["totalDealers", "Dealers"],
  ["totalVehicles", "Vehicles"], ["pendingApprovals", "Pending approvals"], ["approvedVehicles", "Approved vehicles"], ["rejectedListings", "Rejected listings"],
  ["activeBookings", "Active bookings"], ["purchaseRequests", "Purchase requests"], ["completedTransactions", "Completed transactions"]
];
export default function Dashboard() {
  const { data, isLoading, isError } = useStatsQuery();
  const s = data?.data;
  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      {isError && <p className="text-red-600">Could not load statistics.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([k, label]) => (
          <div key={k} className="rounded-xl bg-white p-4 shadow-sm"><div className="text-sm text-slate-500">{label}</div>
            <div className="mt-1 text-3xl font-bold">{isLoading ? "…" : s?.[k] ?? 0}</div></div>
        ))}
      </div>
      <div className="rounded-xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-semibold">Recent activity</h2>
        <ul className="divide-y text-sm">
          {(s?.recentActivity ?? []).map((a: any) => <li key={a.id} className="py-2">{a.actor} — {a.action} <span className="text-slate-400">· {a.createdAt}</span></li>)}
          {!s?.recentActivity?.length && <li className="py-2 text-slate-500">No recent activity.</li>}
        </ul>
      </div>
    </section>
  );
}
