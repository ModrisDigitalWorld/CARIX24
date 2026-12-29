import { createHash, randomBytes } from "node:crypto";
/** 256-bit random token. Only its SHA-256 hash is stored, so a database leak cannot be used to reset passwords. */
export const newToken = () => randomBytes(32).toString("hex");
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
