import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ReplyForm } from "@/components/SupportForms";
import StatusPill from "@/components/StatusPill";
import { closeTicketAction } from "@/app/actions/support";
import { requireUser } from "@/lib/session";
import { getTicket } from "@/modules/support/support.service";
export const metadata: Metadata = { title: "Support ticket", robots: { index: false } };
export const dynamic = "force-dynamic";
export default async function Ticket({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireUser(); const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound(); const t = await getTicket(user.id, id).catch(() => null); if (!t) notFound();
  return (<div className="mx-auto max-w-3xl px-4 py-8"><Link href="/support" className="text-sm text-slate-500 underline">← All tickets</Link>
    <div className="mb-4 mt-2 flex items-center justify-between"><h1 className="text-2xl font-bold">{t.subject}</h1><StatusPill value={t.status} /></div>
    <ul className="space-y-3">{t.messages.map((m) => <li key={m.id} className={`rounded-2xl border p-4 ${m.isStaff ? "bg-brand-light" : "bg-white"}`}><div className="mb-1 text-xs text-slate-500">{m.isStaff ? "Carix24 support" : "You"} · {m.createdAt.toLocaleString("en-IN")}</div><p className="whitespace-pre-line">{m.body}</p></li>)}</ul>
    {t.status !== "closed" ? <div className="mt-6 space-y-3"><ReplyForm ticketId={t.id} /><form action={closeTicketAction}><input type="hidden" name="id" value={t.id} /><button className="text-sm text-slate-600 underline">Mark as resolved and close</button></form></div> : <p className="mt-6 rounded-xl bg-slate-100 p-4 text-sm">This ticket is closed. <Link href="/support" className="font-semibold underline">Open a new ticket</Link> if you still need help.</p>}</div>);
}
