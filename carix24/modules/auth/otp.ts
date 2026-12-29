import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
export const newOtp = () => String(randomInt(0, 1_000_000)).padStart(6, "0");
export const hashOtp = (code: string, userId: string, secret: string) => createHmac("sha256", secret).update(`${userId}:${code}`).digest("hex");
export function otpMatches(code: string, userId: string, secret: string, hash: string) {
  const a = Buffer.from(hashOtp(code, userId, secret)), b = Buffer.from(hash); return a.length === b.length && timingSafeEqual(a, b);
}
