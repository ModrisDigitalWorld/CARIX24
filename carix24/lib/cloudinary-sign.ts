import { createHash } from "node:crypto";
/** Cloudinary signature: sorted key=value pairs joined by &, API secret appended, SHA-1 hex. */
export const signParams = (p: Record<string, string | number>, secret: string) =>
  createHash("sha1").update(Object.keys(p).sort().map((k) => `${k}=${p[k]}`).join("&") + secret).digest("hex");
export const photoFolder = (vehicleId: string, category: string) => `carix24/vehicles/${vehicleId}/${category}`;
/** A client-supplied public_id is only accepted if it lives under this vehicle's own folder and has a safe shape. */
export const isValidPublicId = (vehicleId: string, category: string, publicId: string) =>
  publicId.startsWith(`${photoFolder(vehicleId, category)}/`) && /^[A-Za-z0-9_\/-]{1,200}$/.test(publicId) && !publicId.includes("..");
