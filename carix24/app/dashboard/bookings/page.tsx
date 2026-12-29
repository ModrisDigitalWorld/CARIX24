import type { Metadata } from "next";
import Link from "next/link";
import StatusPill from "@/components/StatusPill";
import { cancelBookingAction } from "@/app/actions/buyer";
import { requireUser } from "@/lib/session";
import { listBookings } from "@/modules/bookings/bookings.service";
export const metadata: Metadata = { title: "My test drives", robots: { index: false } };
export const dynamic = "force-dynamic";
export default async function Bookings() {
  const { user } = await requireUser(); const rows = await listBookings(user.id);
  return (<div className="mx-auto max-w-5xl px-4 py-8"><h1 className="mb-4 text-2xl font-bold">My test drives</h1>
    {!rows.length ? <p className="rounded-2xl border bg-white p-8 text-center text-slate-600">No test drives yet. <Link href="/buy-cars" className="font-semibold text-brand-dark underline">Find a car</Link></p> :
      <ul className="space-y-3">{rows.map((b) => (<li key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white p-4">
        <div><Link href={`/cars/${b.slug}`} className="font-bold hover:underline">{b.year} {b.brand} {b.model} {b.variant}</Link><div className="text-sm text-slate-600">{b.preferredAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })} IST (preferred)</div></div>
        <div className="flex items-center gap-3"><StatusPill value={b.status} />{["requested", "confirmed", "rescheduled"].includes(b.status) && <form action={cancelBookingAction}><input type="hidden" name="id" value={b.id} /><button className="text-sm font-semibold text-red-700 underline">Cancel</button></form>}</div></li>))}</ul>}</div>);
}
