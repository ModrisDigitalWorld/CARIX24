"use server";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { HttpError } from "@/lib/api";
import { currentUser } from "@/lib/session";
import { bulkWithdraw, importDrafts, MAX_IMPORT_BYTES } from "@/modules/dealer/bulk";

export type ImportState = { error?: string; created?: number; errors?: { line: number; message: string }[]; totalRows?: number };
async function dealer() { const c = await currentUser(); if (!c || !c.roles.includes("dealer")) throw new HttpError(403, "Bulk tools are for dealer accounts"); return c.user; }
export async function importDraftsAction(_: ImportState, fd: FormData): Promise<ImportState> {
  try {
    const u = await dealer(), f = fd.get("file"); if (!(f instanceof File) || f.size === 0) return { error: "Choose a CSV file" }; if (f.size > MAX_IMPORT_BYTES) return { error: "That file is too large (200 KB maximum)" };
    const r = await importDrafts(u.id, await f.text()); revalidatePath("/dealer/dashboard"); return r;
  } catch (e) { if (e instanceof HttpError) return { error: e.message }; if (e instanceof ZodError) return { error: e.issues[0].message }; console.error(e); return { error: "Something went wrong. Please try again." }; }
}
export async function bulkWithdrawAction(fd: FormData): Promise<void> {
  const u = await dealer(); const ids = fd.getAll("ids").map(String); if (ids.length) await bulkWithdraw(u.id, ids).catch(console.error); revalidatePath("/dealer/dashboard");
}
