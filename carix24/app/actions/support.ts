"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { HttpError } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { markAllRead, markRead } from "@/modules/notifications/notifications.service";
import { closeTicket, createTicket, replyBody, replyToTicket, ticketBody } from "@/modules/support/support.service";
import type { FormState } from "./auth";

const fail = (e: unknown): FormState => { if (e instanceof HttpError) return { error: e.message }; console.error(e); return { error: "Something went wrong. Please try again." }; };
export async function createTicketAction(_: FormState, fd: FormData): Promise<FormState> {
  const p = ticketBody.safeParse(Object.fromEntries(fd)); if (!p.success) return { error: p.error.issues[0].message };
  const { user } = await requireUser(); let id: string;
  try { id = (await createTicket(user.id, p.data)).id; } catch (e) { return fail(e); }
  redirect(`/support/${id}`);
}
export async function replyTicketAction(_: FormState, fd: FormData): Promise<FormState> {
  const p = replyBody.safeParse(Object.fromEntries(fd)); if (!p.success) return { error: p.error.issues[0].message };
  const { user } = await requireUser(); const id = String(fd.get("ticketId") ?? "");
  try { await replyToTicket(user.id, id, p.data.message); } catch (e) { return fail(e); }
  revalidatePath(`/support/${id}`); return { info: "Reply sent." };
}
export async function closeTicketAction(fd: FormData): Promise<void> { const { user } = await requireUser(); const id = String(fd.get("id") ?? ""); await closeTicket(user.id, id).catch(console.error); revalidatePath(`/support/${id}`); revalidatePath("/support"); }
export async function markReadAction(fd: FormData): Promise<void> { const { user } = await requireUser(); await markRead(user.id, String(fd.get("id") ?? "")); revalidatePath("/notifications"); }
export async function markAllReadAction(): Promise<void> { const { user } = await requireUser(); await markAllRead(user.id); revalidatePath("/notifications"); }
