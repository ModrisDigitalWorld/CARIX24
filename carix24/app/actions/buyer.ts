"use server";
import { revalidatePath } from "next/cache";
import { HttpError } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { bookingBody, purchaseBody } from "@/modules/bookings/bookings.validation";
import * as bookings from "@/modules/bookings/bookings.service";
import * as purchases from "@/modules/purchase-requests/purchase.service";
import { toggleFavorite } from "@/modules/favorites/favorites.service";
import type { FormState } from "./auth";

const fail = (e: unknown): FormState => { if (e instanceof HttpError) return { error: e.message }; console.error(e); return { error: "Something went wrong. Please try again." }; };

export async function toggleFavoriteAction(fd: FormData): Promise<void> {
  const { user } = await requireUser(); const id = String(fd.get("vehicleId") ?? "");
  if (/^[0-9a-f-]{36}$/i.test(id)) { try { await toggleFavorite(user.id, id); } catch (e) { console.error(e); } }
  revalidatePath("/cars/[slug]", "page"); revalidatePath("/dashboard/favorites");
}
export async function bookTestDriveAction(_: FormState, fd: FormData): Promise<FormState> {
  const p = bookingBody.safeParse(Object.fromEntries(fd)); if (!p.success) return { error: p.error.issues[0].message };
  const { user } = await requireUser();
  try { await bookings.createBooking(user.id, p.data); } catch (e) { return fail(e); }
  revalidatePath("/dashboard/bookings"); return { info: "Test drive requested. Our team will confirm the slot with you shortly." };
}
export async function purchaseRequestAction(_: FormState, fd: FormData): Promise<FormState> {
  const p = purchaseBody.safeParse(Object.fromEntries(fd)); if (!p.success) return { error: p.error.issues[0].message };
  const { user } = await requireUser();
  try { await purchases.createPurchaseRequest(user.id, p.data); } catch (e) { return fail(e); }
  revalidatePath("/dashboard/requests"); return { info: "Purchase request submitted. Our team will contact you to coordinate the next steps." };
}
export async function cancelBookingAction(fd: FormData): Promise<void> { const { user } = await requireUser(); try { await bookings.cancelBooking(user.id, String(fd.get("id"))); } catch (e) { console.error(e); } revalidatePath("/dashboard/bookings"); }
export async function cancelPurchaseAction(fd: FormData): Promise<void> { const { user } = await requireUser(); try { await purchases.cancelPurchaseRequest(user.id, String(fd.get("id"))); } catch (e) { console.error(e); } revalidatePath("/dashboard/requests"); }
