import "server-only";
import { HttpError } from "./api";
/** Supabase Storage (private bucket) through its REST API, using the service-role key on the server only. */
const cfg = () => {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY, bucket = process.env.SUPABASE_DOCS_BUCKET ?? "vehicle-documents";
  if (!url || !key) throw new HttpError(503, "Document storage is not configured");
  return { url, key, bucket };
};
export async function uploadPrivate(path: string, bytes: Uint8Array, contentType: string) {
  const c = cfg();
  const res = await fetch(`${c.url}/storage/v1/object/${c.bucket}/${path}`, { method: "POST", headers: { Authorization: `Bearer ${c.key}`, "Content-Type": contentType, "x-upsert": "false" }, body: bytes as unknown as BodyInit });
  if (!res.ok) throw new HttpError(502, "Could not store the document. Please try again.");
}
/** Short-lived link for an authorised viewer. Confidential files are never public. */
export async function signedUrl(path: string, expiresIn = 300): Promise<string | null> {
  const c = cfg();
  const res = await fetch(`${c.url}/storage/v1/object/sign/${c.bucket}/${path}`, { method: "POST", headers: { Authorization: `Bearer ${c.key}`, "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn }) });
  if (!res.ok) return null;
  const { signedURL } = await res.json(); return signedURL ? `${c.url}/storage/v1${signedURL}` : null;
}
