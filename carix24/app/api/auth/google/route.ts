import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { SITE } from "@/config/site";
import { buildAuthUrl, newPkce } from "@/lib/google-core";
import { safeNext } from "@/lib/redirect";
export const dynamic = "force-dynamic";
export const GOOGLE_COOKIE = "g_oauth";
/** Starts "Continue with Google": state (CSRF), nonce (replay) and PKCE verifier live in a short-lived httpOnly cookie. */
export async function GET(req: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) return NextResponse.redirect(new URL("/login?error=google_unavailable", SITE.url));
  const q = new URL(req.url).searchParams, role = q.get("role") === "seller" ? "seller" : "buyer", next = safeNext(q.get("next"), "");
  const state = randomBytes(16).toString("hex"), nonce = randomBytes(16).toString("hex"), { verifier, challenge } = newPkce();
  const res = NextResponse.redirect(buildAuthUrl({ authUrl: process.env.GOOGLE_AUTH_URL ?? "https://accounts.google.com/o/oauth2/v2/auth", clientId, redirectUri: `${SITE.url}/api/auth/google/callback`, state, nonce, challenge }));
  res.cookies.set(GOOGLE_COOKIE, JSON.stringify({ state, nonce, verifier, role, next }), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/auth/google", maxAge: 600 });
  return res;
}
