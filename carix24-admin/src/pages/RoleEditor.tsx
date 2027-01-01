import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useDetailQuery, useSaveMutation } from "../store/api";

export default function RoleEditor() {
  const { id = "" } = useParams();
  const { data, isLoading, isError } = useDetailQuery({ endpoint: "/roles", id });
  const [save, { isLoading: saving }] = useSaveMutation();
  const [sel, setSel] = useState<string[]>([]);
  const r = data?.data;
  useEffect(() => { if (r) setSel(r.permissions); }, [r]);
  if (isLoading) return <p>Loading…</p>;
  if (isError || !r) return <p className="text-red-600">Could not load this role. <Link to="/roles" className="underline">Back</Link></p>;
  const toggle = (k: string) => setSel(sel.includes(k) ? sel.filter((x) => x !== k) : [...sel, k]);
  const submit = async () => { try { await save({ endpoint: "/roles", id, method: "PATCH", body: { permissions: sel } }).unwrap(); toast.success("Permissions saved"); } catch (e: any) { toast.error(e?.data?.message ?? "Could not save"); } };
  return (
    <section className="space-y-4">
      <Link to="/roles" className="text-sm text-slate-500 underline">← Roles</Link>
      <h1 className="text-2xl font-bold capitalize">{r.name.replace(/_/g, " ")} <span className="text-sm font-normal text-slate-500">({r.custom ? "custom role" : "built-in role"})</span></h1>
      {!r.editable && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">This built-in role cannot be edited.</p>}
      <div className="grid gap-2 rounded-xl bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-3">
        {r.allPermissions.map((k: string) => <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={!r.editable} checked={sel.includes(k)} onChange={() => toggle(k)} className="accent-green-600" /> <code>{k}</code></label>)}
      </div>
      {r.editable && <button disabled={saving} onClick={submit} className="rounded-lg bg-brand px-5 py-2 font-semibold text-white disabled:opacity-60">Save permissions</button>}
    </section>
  );
}
