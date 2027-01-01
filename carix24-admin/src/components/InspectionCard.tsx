import { useState } from "react";
import toast from "react-hot-toast";
import { useSaveMutation } from "../store/api";

const CHECKLIST: Record<string, string[]> = {
  Exterior: ["Body panels", "Paint finish", "Glass and lights"], Interior: ["Seats and upholstery", "Dashboard and controls", "AC and heating"],
  Engine: ["Engine condition", "Fluids and leaks", "Battery"], "Tyres and brakes": ["Tyre tread", "Brakes", "Suspension"], Electricals: ["Infotainment", "Power windows", "Warning lights"]
};
const all = Object.entries(CHECKLIST).flatMap(([section, names]) => names.map((name) => ({ section, name })));
type Result = "ok" | "attention" | "fail";

export default function InspectionCard({ vehicleId, latest }: { vehicleId: string; latest: any }) {
  const [save, { isLoading }] = useSaveMutation();
  const [res, setRes] = useState<Record<string, Result>>(Object.fromEntries(all.map((a) => [a.name, "ok" as Result])));
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState("");
  const [open, setOpen] = useState(false);
  const submit = async () => {
    const items = all.map((a) => ({ ...a, result: res[a.name], ...(notes[a.name]?.trim() && { note: notes[a.name].trim() }) }));
    try { const r = await save({ endpoint: "/inspections", method: "POST", body: { vehicleId, summary: summary.trim() || undefined, items } }).unwrap(); toast.success(`Inspection saved (score ${r.data.score}%)`); setOpen(false); }
    catch (e: any) { toast.error(e?.data?.message ?? "Could not save the inspection"); }
  };
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm" data-testid="inspection-card">
      <div className="flex items-center justify-between"><h2 className="font-semibold">Inspection</h2><button onClick={() => setOpen(!open)} className="rounded-lg border px-3 py-1 text-sm font-semibold">{open ? "Close" : latest ? "New inspection" : "Record inspection"}</button></div>
      {latest && <p className="mt-2 text-sm">Latest score: <b>{latest.score}%</b> · {new Date(latest.createdAt).toLocaleDateString("en-IN")}{latest.summary ? ` · ${latest.summary}` : ""}</p>}
      {!latest && !open && <p className="mt-2 text-sm text-slate-500">No inspection recorded. Buyers see the quality report once one exists.</p>}
      {open && <div className="mt-3 space-y-3">
        {Object.entries(CHECKLIST).map(([section, names]) => <fieldset key={section} className="rounded-lg border p-3"><legend className="px-1 text-sm font-semibold">{section}</legend>
          {names.map((n) => <div key={n} className="mb-2 grid grid-cols-[1fr_auto] items-center gap-2 text-sm"><span>{n}</span>
            <select aria-label={`${n} result`} value={res[n]} onChange={(e) => setRes({ ...res, [n]: e.target.value as Result })} className="rounded border px-2 py-1"><option value="ok">OK</option><option value="attention">Needs attention</option><option value="fail">Failed</option></select>
            {res[n] !== "ok" && <input placeholder="Note (optional)" maxLength={200} value={notes[n] ?? ""} onChange={(e) => setNotes({ ...notes, [n]: e.target.value })} className="col-span-2 rounded border px-2 py-1 text-xs" />}</div>)}</fieldset>)}
        <textarea value={summary} onChange={(e) => setSummary(e.target.value)} maxLength={1000} rows={2} placeholder="Summary for buyers (optional)" className="w-full rounded-lg border px-3 py-2 text-sm" />
        <button disabled={isLoading} onClick={submit} className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">Save inspection</button></div>}
    </div>
  );
}
