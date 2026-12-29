import type { Metadata } from "next";
import Link from "next/link";
import { markAllReadAction, markReadAction } from "@/app/actions/support";
import { requireUser } from "@/lib/session";
import { listNotifications } from "@/modules/notifications/notifications.service";
export const metadata: Metadata = { title: "Notifications", robots: { index: false } };
export const dynamic = "force-dynamic";
export default async function Notifications() {
  const { user } = await requireUser(); const items = await listNotifications(user.id);
  return (<div className="mx-auto max-w-3xl px-4 py-8"><div className="mb-4 flex items-center justify-between"><h1 className="text-2xl font-bold">Notifications</h1>{items.some((n) => !n.readAt) && <form action={markAllReadAction}><button className="text-sm font-semibold text-brand-dark underline">Mark all as read</button></form>}</div>
    {!items.length ? <p className="rounded-2xl border bg-white p-8 text-center text-slate-600">Nothing yet. Updates about your listings, test drives and requests appear here.</p> :
      <ul className="space-y-2">{items.map((n) => <li key={n.id} className={`rounded-xl border p-4 ${n.readAt ? "bg-white" : "border-brand bg-brand-light/40"}`}><div className="flex items-start justify-between gap-3"><div><b>{n.title}</b><p className="whitespace-pre-line text-sm text-slate-700">{n.body}</p><div className="mt-1 text-xs text-slate-500">{n.createdAt.toLocaleString("en-IN")}{n.link && <> · <Link href={n.link} className="font-semibold text-brand-dark underline">Open</Link></>}</div></div>
        {!n.readAt && <form action={markReadAction}><input type="hidden" name="id" value={n.id} /><button className="whitespace-nowrap text-xs underline">Mark read</button></form>}</div></li>)}</ul>}</div>);
}
