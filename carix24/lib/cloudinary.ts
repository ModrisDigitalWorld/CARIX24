import "server-only";
import { HttpError } from "./api";
import { photoFolder, signParams } from "./cloudinary-sign";

const cfg = () => {
  const c = { cloud: process.env.CLOUDINARY_CLOUD_NAME, key: process.env.CLOUDINARY_API_KEY, secret: process.env.CLOUDINARY_API_SECRET };
  if (!c.cloud || !c.key || !c.secret) throw new HttpError(503, "Photo uploads are not configured");
  return c as { cloud: string; key: string; secret: string };
};
const base = () => process.env.CLOUDINARY_API_BASE ?? "https://api.cloudinary.com";
export const ALLOWED_FORMATS = "jpg,jpeg,png,webp,avif,jxl";

/** Parameters the browser needs to upload straight to Cloudinary. folder and allowed_formats are part of the signature, so the client cannot change them. */
export function photoUploadSignature(vehicleId: string, category: string) {
  const c = cfg(), timestamp = Math.floor(Date.now() / 1000), folder = photoFolder(vehicleId, category);
  return { cloudName: c.cloud, uploadUrl: `${base()}/v1_1/${c.cloud}/image/upload`, apiKey: c.key, timestamp, folder, allowedFormats: ALLOWED_FORMATS, signature: signParams({ folder, timestamp, allowed_formats: ALLOWED_FORMATS }, c.secret) };
}
/** Confirms the asset really exists in Cloudinary and returns its delivery URL. */
export async function verifyUploaded(publicId: string): Promise<{ url: string }> {
  const c = cfg();
  const res = await fetch(`${base()}/v1_1/${c.cloud}/resources/image/upload/${publicId.split("/").map(encodeURIComponent).join("/")}`, { headers: { Authorization: `Basic ${Buffer.from(`${c.key}:${c.secret}`).toString("base64")}` } });
  if (!res.ok) throw new HttpError(400, "We could not find that photo. Please upload it again.");
  return { url: String((await res.json()).secure_url) };
}
export async function destroyImage(publicId: string) {
  const c = cfg(), timestamp = Math.floor(Date.now() / 1000);
  await fetch(`${base()}/v1_1/${c.cloud}/image/destroy`, { method: "POST", body: new URLSearchParams({ public_id: publicId, timestamp: String(timestamp), api_key: c.key, signature: signParams({ public_id: publicId, timestamp }, c.secret) }) });
}
