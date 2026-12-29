"use client";
import { useActionState } from "react";
import Link from "next/link";
import { bookTestDriveAction, purchaseRequestAction, toggleFavoriteAction } from "@/app/actions/buyer";
import type { FormState } from "@/app/actions/auth";
import { SLOTS, slotLabel } from "@/modules/bookings/bookings.rules";

const init: FormState = {};
const Msg = ({ s }: { s: FormState }) => <>{s.error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{s.error}</p>}{s.info && <p className="rounded-lg bg-green-50 p-2 text-sm text-green-800">{s.info}</p>}</>;
const inp = "w-full rounded-lg border px-3 py-2 text-sm";

export default function CarActions({ vehicleId, loggedIn, saved, nextPath, minDate }: { vehicleId: string; loggedIn: boolean; saved: boolean; nextPath: string; minDate: string }) {
  const [b, book, bp] = useActionState(bookTestDriveAction, init);
  const [p, buy, pp] = useActionState(purchaseRequestAction, init);
  if (!loggedIn) return (
    <div className="space-y-2 rounded-2xl border bg-white p-4">
      <p className="text-sm text-slate-600">Log in to book a test drive, save this car or submit a purchase request.</p>
      <Link href={`/login?next=${encodeURIComponent(nextPath)}`} className="block rounded-lg bg-brand py-2.5 text-center font-semibold text-white hover:bg-brand-dark">Log in to continue</Link>
      <Link href={`/register`} className="block text-center text-sm font-semibold text-brand-dark">Create an account</Link>
    </div>);
  return (
    <div className="space-y-3">
      <form action={toggleFavoriteAction}><input type="hidden" name="vehicleId" value={vehicleId} />
        <button className="w-full rounded-lg border bg-white py-2.5 font-semibold hover:bg-slate-50" aria-pressed={saved}>{saved ? "♥ Saved to shortlist" : "♡ Save to shortlist"}</button></form>
      <details className="rounded-2xl border bg-white p-4"><summary className="cursor-pointer font-semibold">Book a test drive</summary>
        <form action={book} className="mt-3 space-y-2"><input type="hidden" name="vehicleId" value={vehicleId} /><Msg s={b} />
          <input type="date" name="date" min={minDate} required className={inp} aria-label="Preferred date" />
          <select name="slot" required className={inp} aria-label="Preferred time" defaultValue="">{<option value="" disabled>Choose a time</option>}{SLOTS.map((h) => <option key={h} value={h}>{slotLabel(h)}</option>)}</select>
          <button disabled={bp} className="w-full rounded-lg bg-brand py-2 font-semibold text-white disabled:opacity-60">{bp ? "Sending…" : "Request test drive"}</button>
          <p className="text-xs text-slate-500">Our team will confirm the slot. Times are India Standard Time.</p></form></details>
      <details className="rounded-2xl border bg-white p-4"><summary className="cursor-pointer font-semibold">Submit purchase request</summary>
        <form action={buy} className="mt-3 space-y-2"><input type="hidden" name="vehicleId" value={vehicleId} /><Msg s={p} />
          <input type="number" name="offeredPrice" min={1} placeholder="Your offer in ₹ (optional)" className={inp} />
          <textarea name="note" maxLength={500} rows={3} placeholder="Anything we should know? (optional)" className={inp} />
          <button disabled={pp} className="w-full rounded-lg bg-slate-900 py-2 font-semibold text-white disabled:opacity-60">{pp ? "Sending…" : "Submit request"}</button>
          <p className="text-xs text-slate-500">Seller details are never shared. Our team coordinates with both sides.</p></form></details>
    </div>);
}
