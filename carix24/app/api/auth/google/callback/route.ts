import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createRemoteJWKSet } from "jose";
import { SITE } from "@/config/site";
import { HttpError } from "@/lib/api";
import { exchangeCode, verifyIdToken } from "@/lib/google-core";
import { homeFor, safeNext } from "@/lib/redirect";
import { createSession } from "@/lib/session";
import { signInWithGoogle } from "@/modules/auth/auth.service";
export const dynamic = "force-dynamic";
const COOKIE = "g_oauth";
export async function GET(req: Request) {
  const done = (path: string) => { const r = NextResponse.redirect(new URL(path, SITE.url)); r.cookies.set(COOKIE, "", { path: "/api/auth/google", maxAge: 0 }); return r; };
  const fail = (e = "google") => done(`/login?error=${e}`);
  const raw = (await cookies()).get(COOKIE)?.value; if (!raw) return fail();
  let st: { state: string; nonce: string; verifier: string; role: "buyer" | "seller"; next: string }; try { st = JSON.parse(raw); } catch { return fail(); }
  const q = new URL(req.url).searchParams, code = q.get("code");
  if (q.get("error") || !code || !st.state || q.get("state") !== st.state) return fail(); // state mismatch: possible forged callback
  const clientId = process.env.GOOGLE_CLIENT_ID, clientSecret = process.env.GOOGLE_CLIENT_SECRET; if (!clientId || !clientSecret) return fail("google_unavailable");
  try {
    const idToken = await exchangeCode({ tokenUrl: process.env.GOOGLE_TOKEN_URL ?? "https://oauth2.googleapis.com/token", code, verifier: st.verifier, clientId, clientSecret, redirectUri: `${SITE.url}/api/auth/google/callback` });
    const claims = await verifyIdToken(idToken, { clientId, nonce: st.nonce, keys: createRemoteJWKSet(new URL(process.env.GOOGLE_JWKS_URL ?? "https://www.googleapis.com/oauth2/v3/certs")) });
    const u = await signInWithGoogle(claims, st.role === "seller" ? "seller" : "buyer");
    await createSession({ sub: u.id, role: u.role, name: u.name });
    return done(safeNext(st.next, homeFor(u.role)));
  } catch (e) { console.error("google sign-in failed", e instanceof HttpError ? e.message : e); return fail(e instanceof HttpError && e.status === 403 ? "suspended" : "google"); }
}
