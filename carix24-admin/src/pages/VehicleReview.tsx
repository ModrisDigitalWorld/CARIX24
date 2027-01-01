import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { useSaveMutation, useVehicleQuery } from "../store/api";
import type { RootState } from "../store";
import StatusBadge from "../components/StatusBadge";
import InspectionCard from "../components/InspectionCard";

const inr = (v: string | number | null) => (v == null ? "—" : `₹${Number(v).toLocaleString("en-IN")}`);
export default function VehicleReview() {
  const { id = "" } = useParams();
  const { data, isLoading, isError } = useVehicleQuery(id);
  const [save, { isLoading: saving }] = useSaveMutation();
  const user = useSelector((s: RootState) => s.auth.user);
  const can = (p: string) => user?.role === "super_admin" || user?.permissions.includes(p);
  const [note, setNote] = useState("");
  const [edit, setEdit] = useState({ sellingPrice: "", badge: "", highlight: "", isFeatured: false });
  const v = data?.data;

  const setStatus = async (status: string, needsNote = false) => {
    if (needsNote && !note.trim()) return toast.error("Add a note so the owner knows what to fix");
    try { await save({ endpoint: "/vehicles", id, method: "PATCH", body: { status, note: note.trim() || undefined } }).unwrap(); toast.success("Status updated"); setNote(""); }
    catch (e: any) { toast.error(e?.data?.message ?? "Could not update"); }
  };
  const saveEdit = async () => {
    const body: Record<string, unknown> = {};
    if (edit.sellingPrice) body.sellingPrice = Number(edit.sellingPrice);
    if (edit.badge) body.badge = edit.badge === "none" ? null : edit.badge;
    if (edit.highlight) body.highlight = edit.highlight;
    body.isFeatured = edit.isFeatured;
    try { await save({ endpoint: "/vehicles", id, method: "PATCH", body }).unwrap(); toast.success("Listing updated"); }
    catch (e: any) { toast.error(e?.data?.message ?? "Could not update"); }
  };

  if (isLoading) return <p>Loading…</p>;
  if (isError || !v) return <p className="text-red-600">Could not load this vehicle. <Link to="/vehicles" className="underline">Back to vehicles</Link></p>;
  const rows: [string, string | number | null][] = [["Registration no.", v.registrationNumber], ["Year", v.year], ["Registration year", v.registrationYear], ["Kilometres", v.km?.toLocaleString("en-IN")], ["Owners", v.owners], ["Colour", v.colour], ["Insurance", v.insuranceType ? `${v.insuranceType}${v.insuranceValidUntil ? ` · till ${new Date(v.insuranceValidUntil).toLocaleDateString("en-IN")}` : ""}` : null], ["City", v.city], ["Seller type", v.seller], ["Expected price", inr(v.expectedPrice)], ["Selling price", inr(v.sellingPrice)]];
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><Link to="/vehicles" className="text-sm text-slate-500 underline">← Vehicles</Link><h1 className="text-2xl font-bold">{v.year} {v.brand} {v.model} {v.variant}</h1></div>
        <StatusBadge value={v.status} />
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="rounded-xl bg-white p-4 shadow-sm"><h2 className="mb-3 font-semibold">Photos ({v.images.length})</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{v.images.map((i: any) => <a key={i.url} href={i.url} target="_blank" rel="noopener noreferrer" className="block"><img src={i.url} alt={i.category} loading="lazy" className="h-28 w-full rounded-lg object-cover" /><span className="text-xs capitalize text-slate-500">{i.category}</span></a>)}</div></div>
          <div className="rounded-xl bg-white p-4 shadow-sm"><h2 className="mb-3 font-semibold">Documents (private, links expire in 5 minutes)</h2>
            {v.documents.length === 0 ? <p className="text-sm text-slate-500">None uploaded.</p> : <ul className="space-y-2 text-sm">{v.documents.map((d: any) => <li key={d.id} className="flex items-center justify-between"><span className="uppercase">{d.kind}</span>{d.url ? <a href={d.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-dark underline">Open</a> : <span className="text-slate-400">Link unavailable</span>}</li>)}</ul>}</div>
          {can("inspections.manage") && <InspectionCard vehicleId={id} latest={v.inspection} />}
          <div className="rounded-xl bg-white p-4 shadow-sm"><h2 className="mb-3 font-semibold">Details</h2><dl className="grid gap-2 text-sm sm:grid-cols-2">{rows.map(([k, val]) => <div key={k} className="flex justify-between rounded bg-slate-50 px-3 py-1.5"><dt className="text-slate-500">{k}</dt><dd className="font-medium capitalize">{val ?? "—"}</dd></div>)}</dl>{v.description && <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{v.description}</p>}</div>
        </div>
        <div className="space-y-5">
          <div className="rounded-xl bg-white p-4 shadow-sm"><h2 className="mb-2 font-semibold">Owner (staff only)</h2><p className="text-sm">{v.ownerName}</p><p className="text-sm text-slate-600">{v.ownerEmail}</p><p className="text-sm text-slate-600">{v.ownerPhone}</p></div>
          {can("vehicles.approve") && <div className="rounded-xl bg-white p-4 shadow-sm"><h2 className="mb-2 font-semibold">Review decision</h2>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Note to the owner (required for reject / corrections)" className="mb-3 w-full rounded-lg border px-3 py-2 text-sm" />
            <div className="flex flex-wrap gap-2">
              <button disabled={saving} onClick={() => setStatus("published")} className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white">Approve & publish</button>
              <button disabled={saving} onClick={() => setStatus("correction_requested", true)} className="rounded-lg border px-3 py-1.5 text-sm font-semibold">Request correction</button>
              <button disabled={saving} onClick={() => window.confirm("Reject this listing?") && setStatus("rejected", true)} className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-semibold text-red-700">Reject</button>
              {can("vehicles.update") && v.status === "published" && <button disabled={saving} onClick={() => setStatus("sold")} className="rounded-lg border px-3 py-1.5 text-sm font-semibold">Mark sold</button>}
            </div></div>}
          {can("vehicles.update") && <div className="rounded-xl bg-white p-4 shadow-sm"><h2 className="mb-2 font-semibold">Listing settings</h2><div className="space-y-2 text-sm">
            <input type="number" min={1000} placeholder={`Selling price (now ${inr(v.sellingPrice ?? v.expectedPrice)})`} value={edit.sellingPrice} onChange={(e) => setEdit({ ...edit, sellingPrice: e.target.value })} className="w-full rounded-lg border px-3 py-2" />
            <select value={edit.badge} onChange={(e) => setEdit({ ...edit, badge: e.target.value })} className="w-full rounded-lg border px-3 py-2"><option value="">Badge: unchanged ({v.badge ?? "none"})</option><option value="certified">Certified</option><option value="certified_plus">Certified+</option><option value="budget">Budget</option><option value="none">Remove badge</option></select>
            <input maxLength={120} placeholder={`Highlight line (now: ${v.highlight ?? "none"})`} value={edit.highlight} onChange={(e) => setEdit({ ...edit, highlight: e.target.value })} className="w-full rounded-lg border px-3 py-2" />
            <label className="flex items-center gap-2"><input type="checkbox" checked={edit.isFeatured} onChange={(e) => setEdit({ ...edit, isFeatured: e.target.checked })} /> Featured on homepage (currently {v.isFeatured ? "yes" : "no"})</label>
            <button disabled={saving} onClick={saveEdit} className="w-full rounded-lg bg-slate-900 py-2 font-semibold text-white">Save settings</button></div></div>}
          <div className="rounded-xl bg-white p-4 shadow-sm"><h2 className="mb-2 font-semibold">History</h2><ul className="space-y-2 text-sm">{v.history.map((h: any, i: number) => <li key={i}><StatusBadge value={h.to} /> <span className="text-xs text-slate-500">{new Date(h.at).toLocaleString("en-IN")}</span>{h.note && <p className="text-slate-600">{h.note}</p>}</li>)}</ul></div>
        </div>
      </div>
    </section>
  );
}
