import { useState } from "react";
import { useForm } from "react-hook-form";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { Search } from "lucide-react";
import { Link } from "react-router-dom";
import { useListQuery, useSaveMutation } from "../store/api";
import type { RootState } from "../store";
import type { Resource } from "../config/resources";
import StatusBadge from "./StatusBadge";

export default function ResourcePage({ r }: { r: Resource }) {
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const user = useSelector((s: RootState) => s.auth.user);
  const can = (p: string) => user?.role === "super_admin" || user?.permissions.includes(p);
  const params: Record<string, string | number> = { page, pageSize: 20, ...(q && { q }), ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) };
  const { data, isFetching, isError } = useListQuery({ endpoint: r.endpoint, params });
  const [save, { isLoading: saving }] = useSaveMutation();
  const { register, handleSubmit, reset } = useForm<Record<string, string>>();

  const run = async (id: string, a: NonNullable<Resource["actions"]>[number]) => {
    if (a.confirm && !window.confirm(`${a.label}? This is recorded in the audit log.`)) return;
    try { await save({ endpoint: r.endpoint, id, method: a.method, body: a.body }).unwrap(); toast.success(`${a.label} done`); }
    catch (e: any) { toast.error(e?.data?.message ?? "Action failed"); }
  };
  const create = handleSubmit(async (values) => {
    const body: Record<string, unknown> = {};
    for (const f of r.create ?? []) { const v = (values[f.key] ?? "").trim(); if (v === "") continue; body[f.key] = f.list ? v.split(",").map((x) => x.trim()).filter(Boolean) : v; }
    try { await save({ endpoint: r.endpoint, method: "POST", body }).unwrap(); toast.success("Created"); reset(); }
    catch (e: any) { toast.error(e?.data?.message ?? "Could not create"); }
  });
  const rows = data?.data ?? [];
  const total = data?.meta.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / 20));
  const tone = { ok: "text-green-700 hover:bg-green-50", bad: "text-red-700 hover:bg-red-50", neutral: "text-slate-700 hover:bg-slate-100" };

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">{r.title}</h1>
      {r.create && can(r.permission) && (
        <form onSubmit={create} className="grid gap-3 rounded-xl bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
          {r.create.map((f) => <input key={f.key} placeholder={f.label} required={!f.optional} {...register(f.key)} className="rounded-lg border px-3 py-2 text-sm" />)}
          <button disabled={saving} className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60">Add</button>
        </form>
      )}
      <div className="flex flex-wrap gap-3 rounded-xl bg-white p-3 shadow-sm">
        <div className="relative min-w-[200px] flex-1"><Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search…" className="w-full rounded-lg border py-2 pl-9 pr-3 text-sm" /></div>
        {r.filters?.map((f) => (
          <select key={f.key} value={filters[f.key] ?? ""} onChange={(e) => { setFilters({ ...filters, [f.key]: e.target.value }); setPage(1); }} className="rounded-lg border px-3 py-2 text-sm capitalize">
            <option value="">All {f.label.toLowerCase()}</option>{f.options.map((o) => <option key={o} value={o}>{o.replace(/_/g, " ")}</option>)}
          </select>
        ))}
      </div>
      <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{r.columns.map((c) => <th key={c.key} className="px-4 py-3">{c.label}</th>)}{r.actions && <th className="px-4 py-3">Actions</th>}</tr></thead>
          <tbody>
            {isFetching && <tr><td className="px-4 py-6 text-slate-500" colSpan={9}>Loading…</td></tr>}
            {isError && <tr><td className="px-4 py-6 text-red-600" colSpan={9}>Could not load data. Check the API URL and your permissions.</td></tr>}
            {!isFetching && !isError && rows.length === 0 && <tr><td className="px-4 py-6 text-slate-500" colSpan={9}>No records found.</td></tr>}
            {rows.map((row) => (
              <tr key={row.id} className="border-t">
                {r.columns.map((c) => <td key={c.key} className="px-4 py-3">{c.key === "status" ? <StatusBadge value={row[c.key]} /> : (r.path === "vehicles" && c.key === "title") || (["tickets", "complaints"].includes(r.path) && c.key === "subject") || (r.path === "cms" && c.key === "title") || (r.path === "roles" && c.key === "name") ? <Link to={`/${r.path}/${row.id}`} className="font-semibold text-brand-dark underline">{String(row[c.key])}</Link> : String(row[c.key] ?? "—")}</td>)}
                {r.actions && <td className="whitespace-nowrap px-4 py-3">{r.actions.filter((a) => can(a.permission)).map((a) => (
                  <button key={a.label} onClick={() => run(row.id, a)} className={`mr-1 rounded-md px-2 py-1 text-xs font-semibold ${tone[a.tone ?? "neutral"]}`}>{a.label}</button>))}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-500">{total} records</span>
        <div className="flex items-center gap-2">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border bg-white px-3 py-1 disabled:opacity-40">Prev</button>
          <span>{page} / {pages}</span>
          <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="rounded-lg border bg-white px-3 py-1 disabled:opacity-40">Next</button>
        </div>
      </div>
    </section>
  );
}
