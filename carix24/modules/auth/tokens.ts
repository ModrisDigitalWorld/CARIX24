import "server-only";
import { db } from "@/lib/db";
import { passwordResetTokens } from "@/db/schema";
import type { Tx } from "@/modules/notifications/notifications.service";
import { hashToken, newToken } from "./reset-token";
export type TokenPurpose = "reset" | "invite" | "verify_email";
/** Creates a single-use token and returns the raw value (only its hash is stored). */
export async function issueToken(dbx: typeof db | Tx, userId: string, purpose: TokenPurpose, minutes: number) {
  const token = newToken();
  await dbx.insert(passwordResetTokens).values({ userId, tokenHash: hashToken(token), purpose, expiresAt: new Date(Date.now() + minutes * 60_000) });
  return token;
}
