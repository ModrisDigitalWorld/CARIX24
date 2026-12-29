import type { Metadata } from "next";
import Link from "next/link";
import { NewTicketForm } from "@/components/SupportForms";
import StatusPill from "@/components/StatusPill";
import { requireUser } from "@/lib/session";
import { listTickets } from "@/modules/support/support.service";
export const metadata: Metadata = { title: "Support", robots: { index: false } };
export const dynamic = "force-dynamic";
export default async function Support() {
  const { user } = await requireUser(); const tickets = await listTickets(user.id);
  return (<div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 lg:grid-cols-[1fr_380px]"><section><h1 className="mb-4 text-2xl font-bold">My support tickets</h1>
    {!tickets.length ? <p className="rounded-2xl border bg-white p-8 text-center text-slate-600">No tickets yet.</p> : <ul className="space-y-2">{tickets.map((t) => <li key={t.id}><Link href={`/support/${t.id}`} className="flex items-center justify-between rounded-xl border bg-white px-4 py-3 hover:shadow-sm"><span><b>{t.subject}</b><span className="ml-2 text-xs capitalize text-slate-500">{t.category}</span></span><StatusPill value={t.status} /></Link></li>)}</ul>}</section><NewTicketForm /></div>);
}
