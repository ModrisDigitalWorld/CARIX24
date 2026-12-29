"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { HttpError } from "@/lib/api";
import { currentUser } from "@/lib/session";
import { photoUploadSignature } from "@/lib/cloudinary";
import { PHOTO_CATEGORIES } from "@/config/sell";
import * as sell from "@/modules/sell/sell.service";
import { modelsByBrand, variantsByModel } from "@/modules/catalog/catalog.lookup";
import { withdrawVehicle } from "@/modules/vehicles/vehicles.owner";

export type Res<T = null> = { ok: true; data: T } | { ok: false; error: string };
async function seller() {
  const c = await currentUser(); if (!c) throw new HttpError(401, "Please log in again");
  if (!c.roles.some((r) => r === "seller" || r === "dealer")) throw new HttpError(403, "Only seller or dealer accounts can list cars");
  return c.user;
}
async function wrap<T>(fn: () => Promise<T>): Promise<Res<T>> {
  try { return { ok: true, data: await fn() }; }
  catch (e) {
    if (e instanceof ZodError) return { ok: false, error: e.issues[0].message };
    if (e instanceof HttpError) return { ok: false, error: e.message };
    console.error(e); return { ok: false, error: "Something went wrong. Please try again." };
  }
}
export async function createDraftAction(): Promise<void> {
  const c = await currentUser(); if (!c) redirect("/login?next=/sell-car");
  if (!c.roles.some((r) => r === "seller" || r === "dealer")) redirect("/sell-car?notice=role");
  const d = await sell.createDraft(c.user.id); redirect(`/sell-car/new?draft=${d.id}`);
}
export async function listModelsAction(brandId: string) { return wrap(async () => { await seller(); return modelsByBrand(brandId); }); }
export async function listVariantsAction(modelId: string) { return wrap(async () => { await seller(); return variantsByModel(modelId); }); }
export async function saveDraftAction(draftId: string, patch: unknown) { return wrap(async () => { const u = await seller(); await sell.saveDraft(u.id, draftId, patch); return null; }); }
export async function photoSignatureAction(draftId: string, category: string) {
  return wrap(async () => {
    const u = await seller(); if (!(PHOTO_CATEGORIES as readonly string[]).includes(category)) throw new HttpError(400, "Unknown photo type");
    const d = await sell.getDraft(u.id, draftId); return photoUploadSignature(d.vehicleId, category);
  });
}
export async function registerPhotoAction(draftId: string, category: string, publicId: string) { return wrap(async () => sell.addPhoto((await seller()).id, draftId, category, publicId)); }
export async function removePhotoAction(draftId: string, publicId: string) { return wrap(async () => sell.removePhoto((await seller()).id, draftId, publicId)); }
export async function submitDraftAction(draftId: string) {
  return wrap(async () => { const r = await sell.submitDraft((await seller()).id, draftId); revalidatePath("/seller/dashboard"); revalidatePath("/dealer/dashboard"); return r; });
}
/** The listing id is bound into the action (startEditAction.bind(null, id)); a button's name/value is not reliably delivered to server actions. */
export async function startEditAction(vehicleId: string, _fd?: FormData): Promise<void> {
  const c = await currentUser(); if (!c) redirect("/login");
  let id: string; try { id = (await sell.startEdit(c.user.id, vehicleId)).id; } catch (e) { console.error(e); redirect(c.roles.includes("dealer") ? "/dealer/dashboard?edit=blocked" : "/seller/dashboard?edit=blocked"); }
  redirect(`/sell-car/new?draft=${id}`);
}
export async function deleteDraftAction(fd: FormData): Promise<void> { const u = await seller(); await sell.deleteDraft(u.id, String(fd.get("id"))).catch(console.error); revalidatePath("/seller/dashboard"); revalidatePath("/dealer/dashboard"); }
export async function withdrawVehicleAction(vehicleId: string, _fd?: FormData): Promise<void> { const u = await seller(); await withdrawVehicle(u.id, vehicleId).catch(console.error); revalidatePath("/seller/dashboard"); revalidatePath("/dealer/dashboard"); }
