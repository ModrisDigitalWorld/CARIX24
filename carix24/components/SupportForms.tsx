"use client";
import { keepForm } from "@/lib/keep-form";
import { useActionState, useEffect, useRef } from "react";
import { createTicketAction, replyTicketAction } from "@/app/actions/support";
import type { FormState } from "@/app/actions/auth";
const init: FormState = {}, inp = "w-full rounded-lg border px-3 py-2";
const Msg = ({ s }: { s: FormState }) => <>{s.error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{s.error}</p>}{s.info && <p className="rounded-lg bg-green-50 p-2 text-sm text-green-800">{s.info}</p>}</>;
export function NewTicketForm() {
  const [s, action, pending] = useActionState(createTicketAction, init);
  return (<form onSubmit={keepForm(action)} className="space-y-3 rounded-2xl border bg-white p-5"><h2 className="font-bold">Contact support</h2><Msg s={s} />
    <input name="subject" required minLength={3} maxLength={120} placeholder="Subject" className={inp} />
    <select name="category" required defaultValue="general" className={inp}><option value="general">General question</option><option value="listing">My listing</option><option value="booking">Test drive</option><option value="purchase">Purchase</option><option value="complaint">Complaint</option></select>
    <textarea name="message" required minLength={5} maxLength={2000} rows={4} placeholder="How can we help?" className={inp} />
    <button disabled={pending} className="rounded-lg bg-brand px-5 py-2 font-semibold text-white disabled:opacity-60">{pending ? "Sending…" : "Send"}</button></form>);
}
export function ReplyForm({ ticketId }: { ticketId: string }) {
  const [s, action, pending] = useActionState(replyTicketAction, init); const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (s.info) ref.current?.reset(); }, [s]); // clear the box only after a successful send
  return (<form ref={ref} onSubmit={keepForm(action)} className="space-y-2"><input type="hidden" name="ticketId" value={ticketId} /><Msg s={s} /><textarea name="message" required maxLength={2000} rows={3} placeholder="Write a reply…" className={inp} /><button disabled={pending} className="rounded-lg bg-brand px-5 py-2 font-semibold text-white disabled:opacity-60">{pending ? "Sending…" : "Reply"}</button></form>);
}
