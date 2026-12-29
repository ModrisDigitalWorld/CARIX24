import { randomUUID } from "node:crypto";
import { ok, handle, HttpError } from "@/lib/api";
import { currentUser } from "@/lib/session";
import { detectFileType, MIME } from "@/lib/filetype";
import { uploadPrivate } from "@/lib/storage";
import { rateLimit } from "@/lib/ratelimit";
import { DOC_KINDS, MAX_DOC_BYTES } from "@/config/sell";
import { addDocument, getDraft } from "@/modules/sell/sell.service";

/** Private document upload. Auth by session cookie (SameSite=Lax) plus an explicit Origin check against cross-site forms. */
export async function POST(req: Request) {
  try {
    const origin = req.headers.get("origin"); if (origin && new URL(origin).host !== new URL(req.url).host) throw new HttpError(403, "Cross-site request blocked");
    const c = await currentUser(); if (!c) throw new HttpError(401, "Please log in");
    if (!c.roles.some((r) => r === "seller" || r === "dealer")) throw new HttpError(403, "Only sellers and dealers can upload documents");
    await rateLimit(`doc:${c.user.id}`, 60, 3600);
    const fd = await req.formData(), draftId = String(fd.get("draftId") ?? ""), kind = String(fd.get("kind") ?? ""), file = fd.get("file");
    if (!/^[0-9a-f-]{36}$/i.test(draftId) || !(DOC_KINDS as readonly string[]).includes(kind)) throw new HttpError(400, "Invalid request");
    if (!(file instanceof File) || file.size === 0) throw new HttpError(400, "Choose a file to upload");
    if (file.size > MAX_DOC_BYTES) throw new HttpError(413, "File is too large (maximum 4 MB)");
    const draft = await getDraft(c.user.id, draftId), bytes = new Uint8Array(await file.arrayBuffer()), type = detectFileType(bytes);
    const head = Array.from(bytes.slice(0, 12))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join(" ");
    console.warn("doc upload check", { name: file.name, mime: file.type, type, head });
    if (!type || type === "webp") throw new HttpError(415, "Upload a PDF, JPG or PNG file");
    const path = `${draft.vehicleId}/${kind}-${randomUUID()}.${type === "jpeg" ? "jpg" : type}`;
    await uploadPrivate(path, bytes, MIME[type]);
    const docs = await addDocument(c.user.id, draftId, { kind, path, mime: MIME[type], size: file.size });
    return ok({ documents: docs.map((d) => ({ kind: d.kind, size: d.size })) }, "Document uploaded");
  } catch (e) { return handle(e); }
}
