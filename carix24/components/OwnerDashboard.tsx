import Link from "next/link";
import StatusPill from "./StatusPill";
import { createDraftAction, deleteDraftAction, startEditAction, withdrawVehicleAction } from "@/app/actions/sell";
import { bulkWithdrawAction } from "@/app/actions/dealer";
import ImportCsvForm from "./ImportCsvForm";
import { EDITABLE } from "@/modules/sell/sell.service";
import { formatPrice } from "@/lib/format";
import { listDrafts } from "@/modules/sell/sell.service";
import { listOwnerVehicles } from "@/modules/vehicles/vehicles.owner";

const WITHDRAWABLE = ["pending", "under_review", "correction_requested", "published"];
const TABS: [string, string, string[] | null][] = [["all", "All", null], ["pending", "Pending approval", ["pending", "under_review", "correction_requested"]], ["live", "Approved & live", ["published", "approved"]], ["rejected", "Rejected", ["rejected"]], ["closed", "Sold / inactive", ["sold", "inactive"]]];
export default async function OwnerDashboard({ userId, tab = "all", submitted, dealer = false, editBlocked = false }: { userId: string; tab?: string; submitted?: boolean; dealer?: boolean; editBlocked?: boolean }) {
  const [vehicles, drafts] = await Promise.all([listOwnerVehicles(userId), listDrafts(userId)]);
  const count = (statuses: string[] | null) => (statuses ? vehicles.filter((v) => statuses.includes(v.status)).length : vehicles.length);
  const active = TABS.find((t) => t[0] === tab) ?? TABS[0], rows = active[2] ? vehicles.filter((v) => active[2]!.includes(v.status)) : vehicles;
  const totals = vehicles.reduce((a, v) => ({ views: a.views + v.views, requests: a.requests + v.requests, drives: a.drives + v.drives }), { views: 0, requests: 0, drives: 0 });
  return (
    <div className="mt-6 space-y-6">
      {editBlocked && <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">That listing cannot be edited right now. A live listing must be withdrawn first.</p>}
      {submitted && <p className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">Your car was submitted. Our team will review it and update the status here.</p>}
      <div className="flex flex-wrap items-center justify-between gap-3"><div className="grid grid-cols-3 gap-3 text-center">{[["Views", totals.views], ["Purchase requests", totals.requests], ["Test drives", totals.drives]].map(([l, n]) => <div key={l} className="rounded-xl border bg-white px-4 py-2"><div className="text-xl font-bold">{n}</div><div className="text-xs text-slate-500">{l}</div></div>)}</div>
        <div className="flex flex-wrap items-center gap-2">{dealer && <a href="/api/v1/dealer/inventory" className="rounded-lg border bg-white px-4 py-2 text-sm font-semibold">Export CSV</a>}<form action={createDraftAction}><button className="rounded-lg bg-brand px-5 py-2.5 font-semibold text-white hover:bg-brand-dark">+ Add vehicle</button></form></div></div>
      {dealer && <ImportCsvForm />}
      {drafts.length > 0 && <section><h2 className="mb-2 font-bold">Drafts</h2><ul className="space-y-2">{drafts.map((d) => { const x = d.data as Record<string, any>; return (
        <li key={d.id} className="flex items-center justify-between rounded-xl border bg-white px-4 py-3 text-sm"><span>{x.registrationNumber || x.manufacturingYear ? `${x.manufacturingYear ?? ""} ${x.registrationNumber ?? ""}` : "Untitled draft"} <span className="text-slate-400">· saved {d.updatedAt.toLocaleDateString("en-IN")}</span></span>
          <span className="flex items-center gap-3"><Link href={`/sell-car/new?draft=${d.id}`} className="font-semibold text-brand-dark underline">Continue</Link><form action={deleteDraftAction}><input type="hidden" name="id" value={d.id} /><button className="text-red-700 underline">Delete</button></form></span></li>); })}</ul></section>}
      <nav aria-label="Listing status" className="flex flex-wrap gap-2">{TABS.map(([k, l, st]) => <Link key={k} href={`?tab=${k}`} className={`rounded-full px-4 py-1.5 text-sm ${k === active[0] ? "bg-brand text-white" : "border bg-white"}`}>{l} ({count(st)})</Link>)}</nav>
      {rows.length === 0 ? <p className="rounded-2xl border bg-white p-8 text-center text-slate-600">No vehicles here yet.</p> :
        <form className="overflow-x-auto rounded-2xl border bg-white"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{dealer && <th className="px-4 py-3"><span className="sr-only">Select</span></th>}<th className="px-4 py-3">Vehicle</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Views</th><th className="px-4 py-3">Requests</th><th className="px-4 py-3">Drives</th><th className="px-4 py-3" /></tr></thead>
          <tbody>{rows.map((v) => (<tr key={v.id} className="border-t align-top" data-testid="vehicle-row">{dealer && <td className="px-4 py-3">{WITHDRAWABLE.includes(v.status) && <input type="checkbox" name="ids" value={v.id} aria-label={`Select ${v.brand} ${v.model}`} />}</td>}<td className="px-4 py-3 font-medium">{v.year} {v.brand} {v.model} <span className="text-slate-500">{v.variant}</span></td><td className="px-4 py-3">{formatPrice(Number(v.price))}</td>
            <td className="px-4 py-3"><StatusPill value={v.status} />{["rejected", "correction_requested"].includes(v.status) && v.note && <p className="mt-1 max-w-xs text-xs text-slate-600">Note from our team: {v.note}</p>}</td><td className="px-4 py-3">{v.views}</td><td className="px-4 py-3">{v.requests}</td><td className="px-4 py-3">{v.drives}</td>
            <td className="whitespace-nowrap px-4 py-3">{v.status === "published" && <Link href={`/cars/${v.slug}`} className="mr-3 font-semibold text-brand-dark underline">View</Link>}{(EDITABLE as readonly string[]).includes(v.status) && <button formAction={startEditAction.bind(null, v.id)} className="mr-3 font-semibold text-brand-dark underline">Edit</button>}{WITHDRAWABLE.includes(v.status) && <button formAction={withdrawVehicleAction.bind(null, v.id)} className="text-red-700 underline">Withdraw</button>}</td></tr>))}</tbody></table>{dealer && <div className="border-t bg-slate-50 px-4 py-2"><button formAction={bulkWithdrawAction} className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-sm font-semibold text-red-700">Withdraw selected</button></div>}</form>}
    </div>
  );
}
