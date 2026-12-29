import type { Metadata } from "next";
import Link from "next/link";
import StatusPill from "@/components/StatusPill";
import { cancelPurchaseAction } from "@/app/actions/buyer";
import { formatPrice } from "@/lib/format";
import { requireUser } from "@/lib/session";
import { listPurchaseRequests } from "@/modules/purchase-requests/purchase.service";
export const metadata: Metadata = { title: "My purchase requests", robots: { index: false } };
export const dynamic = "force-dynamic";
export default async function Requests() {
  const { user } = await requireUser(); const rows = await listPurchaseRequests(user.id);
  return (<div className="mx-auto max-w-5xl px-4 py-8"><h1 className="mb-4 text-2xl font-bold">My purchase requests</h1>
    {!rows.length ? <p className="rounded-2xl border bg-white p-8 text-center text-slate-600">No purchase requests yet. <Link href="/buy-cars" className="font-semibold text-brand-dark underline">Browse used cars</Link></p> :
      <ul className="space-y-3">{rows.map((r) => (<li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white p-4">
        <div><Link href={`/cars/${r.slug}`} className="font-bold hover:underline">{r.year} {r.brand} {r.model} {r.variant}</Link><div className="text-sm text-slate-600">Submitted {r.createdAt.toLocaleDateString("en-IN")}{r.offeredPrice ? ` · Your offer ${formatPrice(Number(r.offeredPrice))}` : ""}</div></div>
        <div className="flex items-center gap-3"><StatusPill value={r.status} />{["new", "assigned", "in_progress"].includes(r.status) && <form action={cancelPurchaseAction}><input type="hidden" name="id" value={r.id} /><button className="text-sm font-semibold text-red-700 underline">Cancel</button></form>}</div></li>))}</ul>}</div>);
}
