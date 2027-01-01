import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useDetailQuery, useSaveMutation } from "../store/api";
import StatusBadge from "../components/StatusBadge";

export default function TicketThread({ endpoint }: { endpoint: "/tickets" | "/complaints" }) {
  const { id = "" } = useParams();
  const { data, isLoading, isError } = useDetailQuery({ endpoint, id });
  const [save, { isLoading: saving }] = useSaveMutation();
  const [reply, setReply] = useState("");
  const t = data?.data;
  const patch = async (body: Record<string, unknown>, ok: string) => { try { await save({ endpoint, id, method: "PATCH", body }).unwrap(); toast.success(ok); return true; } catch (e: any) { toast.error(e?.data?.message ?? "Could not update"); return false; } };
  if (isLoading) return <p>Loading…</p>;
  if (isError || !t) return <p className="text-red-600">Could not load this ticket. <Link to={endpoint} className="underline">Back</Link></p>;
  return (
    <section className="space-y-4">
      <Link to={endpoint} className="text-sm text-slate-500 underline">← Back</Link>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold">{t.subject}</h1><div className="flex items-center gap-2"><span className="text-xs capitalize text-slate-500">{t.category} · {t.priority} priority</span><StatusBadge value={t.status} /></div></div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <ul className="space-y-3">{t.messages.map((m: any) => <li key={m.id} className={`rounded-xl p-4 shadow-sm ${m.isStaff ? "bg-green-50" : "bg-white"}`}><div className="mb-1 text-xs text-slate-500">{m.isStaff ? `Staff · ${m.author}` : m.author} · {new Date(m.at).toLocaleString("en-IN")}</div><p className="whitespace-pre-line text-sm">{m.body}</p></li>)}</ul>
          <div className="rounded-xl bg-white p-4 shadow-sm"><textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={4} maxLength={2000} placeholder="Reply to the customer (they are notified by email)" className="mb-2 w-full rounded-lg border px-3 py-2 text-sm" />
            <button disabled={saving || !reply.trim()} onClick={async () => { if (await patch({ reply: reply.trim() }, "Reply sent")) setReply(""); }} className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Send reply</button></div>
        </div>
        <div className="space-y-3">
          <div className="rounded-xl bg-white p-4 text-sm shadow-sm"><h2 className="mb-2 font-semibold">Customer</h2><p>{t.userName}</p><p className="text-slate-600">{t.userEmail}</p><p className="text-slate-600">{t.userPhone}</p></div>
          <div className="space-y-2 rounded-xl bg-white p-4 shadow-sm"><h2 className="font-semibold">Actions</h2>
            {t.status === "closed" ? <button disabled={saving} onClick={() => patch({ status: "open" }, "Reopened")} className="w-full rounded-lg border px-3 py-2 text-sm font-semibold">Reopen</button> : <button disabled={saving} onClick={() => patch({ status: "closed" }, "Closed")} className="w-full rounded-lg border px-3 py-2 text-sm font-semibold">Close ticket</button>}
            <button disabled={saving} onClick={() => patch({ priority: t.priority === "high" ? "normal" : "high" }, "Priority updated")} className="w-full rounded-lg border px-3 py-2 text-sm font-semibold">{t.priority === "high" ? "Set normal priority" : "Mark high priority"}</button></div>
        </div>
      </div>
    </section>
  );
}
