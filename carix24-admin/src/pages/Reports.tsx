import { useState } from "react";
import { useReportsQuery } from "../store/api";

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const SERIES: [keyof any, string, string][] = [["newUsers", "New users", "bg-slate-500"], ["listings", "Listings submitted", "bg-blue-500"], ["testDrives", "Test drives", "bg-amber-500"], ["requests", "Purchase requests", "bg-purple-500"], ["sales", "Sales", "bg-green-600"]];
export default function Reports() {
  const [days, setDays] = useState(30);
  const { data, isLoading, isError } = useReportsQuery(days);
  const r = data?.data;
  if (isError) return <p className="text-red-600">Could not load the report.</p>;
  const max = (k: string) => Math.max(1, ...(r?.daily ?? []).map((d: any) => d[k]));
  const kpis: [string, string | number][] = r ? [["New users", r.totals.newUsers], ["Listings submitted", r.totals.listingsSubmitted], ["Listings published", r.totals.listingsPublished], ["Test drives", r.totals.testDrives], ["Purchase requests", r.totals.purchaseRequests], ["Sales completed", r.totals.salesCompleted], ["Sales value", inr(r.totals.salesValue)], ["Avg. hours to approval", r.avgHoursToApproval ?? "—"]] : [];
  return (
    <section className="space-y-5" data-testid="reports">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold">Reports</h1>
        <select aria-label="Date range" value={days} onChange={(e) => setDays(+e.target.value)} className="rounded-lg border bg-white px-3 py-2 text-sm"><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option></select></div>
      {isLoading && <p>Loading…</p>}
      {r && <>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{kpis.map(([l, v]) => <div key={l} className="rounded-xl bg-white p-4 shadow-sm"><div className="text-xs uppercase text-slate-500">{l}</div><div className="mt-1 text-2xl font-bold" data-testid={`kpi-${l}`}>{v}</div></div>)}</div>
        <div className="grid gap-4 lg:grid-cols-2">{SERIES.map(([k, label, color]) => (
          <div key={String(k)} className="rounded-xl bg-white p-4 shadow-sm"><h2 className="mb-2 text-sm font-semibold">{label} per day</h2>
            <div className="flex h-24 items-end gap-px" role="img" aria-label={`${label} per day`}>{r.daily.map((d: any) => <div key={d.date} title={`${d.date}: ${d[k as string]}`} className={`flex-1 ${color}`} style={{ height: `${Math.max(2, (d[k as string] / max(k as string)) * 100)}%` }} />)}</div></div>))}</div>
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-xl bg-white p-4 shadow-sm"><h2 className="mb-2 font-semibold">Funnel</h2><ol className="space-y-1 text-sm">{[["Views of live cars (lifetime)", r.funnel.views], ["Test drives", r.funnel.testDrives], ["Purchase requests", r.funnel.purchaseRequests], ["Sales", r.funnel.sales]].map(([l, n]) => <li key={String(l)} className="flex justify-between"><span>{l}</span><b>{n}</b></li>)}</ol></div>
          <div className="rounded-xl bg-white p-4 shadow-sm"><h2 className="mb-2 font-semibold">Top brands (live)</h2><ul className="space-y-1 text-sm">{r.topBrands.map((b: any) => <li key={b.brand} className="flex justify-between"><span>{b.brand}</span><b>{b.count}</b></li>)}{!r.topBrands.length && <li className="text-slate-500">No live cars.</li>}</ul></div>
          <div className="rounded-xl bg-white p-4 shadow-sm"><h2 className="mb-2 font-semibold">Live cars by city</h2><ul className="space-y-1 text-sm">{r.byCity.map((c: any) => <li key={c.city} className="flex justify-between"><span>{c.city}</span><b>{c.count}</b></li>)}{!r.byCity.length && <li className="text-slate-500">No live cars.</li>}</ul></div>
        </div></>}
    </section>
  );
}
