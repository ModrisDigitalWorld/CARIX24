import { createHash, randomBytes } from "node:crypto";
import { jwtVerify, type JWTVerifyGetKey, type KeyLike } from "jose";
export const GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
export function newPkce() { const verifier = randomBytes(32).toString("base64url"); return { verifier, challenge: createHash("sha256").update(verifier).digest("base64url") }; }
export function buildAuthUrl(o: { authUrl: string; clientId: string; redirectUri: string; state: string; nonce: string; challenge: string }) {
  const u = new URL(o.authUrl);
  for (const [k, v] of Object.entries({ response_type: "code", client_id: o.clientId, redirect_uri: o.redirectUri, scope: "openid email profile", state: o.state, nonce: o.nonce, code_challenge: o.challenge, code_challenge_method: "S256", prompt: "select_account" })) u.searchParams.set(k, v);
  return u.toString();
}
export interface GoogleClaims { sub: string; email: string; emailVerified: boolean; name: string }
/** Verifies signature, issuer, audience, expiry and nonce of a Google ID token. Throws on any problem. */
export async function verifyIdToken(idToken: string, o: { clientId: string; nonce: string; keys: JWTVerifyGetKey | KeyLike | Uint8Array; issuers?: string[] }): Promise<GoogleClaims> {
  const { payload } = await jwtVerify(idToken, o.keys as never, { audience: o.clientId, issuer: o.issuers ?? GOOGLE_ISSUERS, algorithms: ["RS256"] });
  if (payload.nonce !== o.nonce) throw new Error("nonce mismatch");
  if (!payload.sub || typeof payload.email !== "string") throw new Error("missing claims");
  return { sub: payload.sub, email: payload.email.toLowerCase(), emailVerified: payload.email_verified === true || payload.email_verified === "true", name: String(payload.name ?? payload.email.split("@")[0]) };
}
export async function exchangeCode(o: { tokenUrl: string; code: string; verifier: string; clientId: string; clientSecret: string; redirectUri: string }, fetchImpl: typeof fetch = fetch): Promise<string> {
  const res = await fetchImpl(o.tokenUrl, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "authorization_code", code: o.code, code_verifier: o.verifier, client_id: o.clientId, client_secret: o.clientSecret, redirect_uri: o.redirectUri }) });
  if (!res.ok) throw new Error(`token endpoint responded ${res.status}`);
  const j = await res.json(); if (typeof j.id_token !== "string") throw new Error("no id_token in response"); return j.id_token;
}
