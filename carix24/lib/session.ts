import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "./db";
import { users, userRoles, roles } from "@/db/schema";
import { SESSION_COOKIE, homeFor, type WebRole } from "./redirect";
import { sessionRevoked } from "./session-valid";

export interface Claims { sub: string; role: WebRole; name: string; iat?: number }
const key = () => { const s = process.env.JWT_SECRET; if (!s || s.length < 32) throw new Error("JWT_SECRET must be at least 32 chars"); return new TextEncoder().encode(s); };

export async function createSession(c: Claims) {
  const token = await new SignJWT({ role: c.role, name: c.name }).setProtectedHeader({ alg: "HS256" }).setAudience("web").setSubject(c.sub).setIssuedAt().setExpirationTime("7d").sign(key());
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 7 * 86400 });
}
export async function destroySession() { (await cookies()).delete(SESSION_COOKIE); }

/** Cheap read (no DB): used for display such as the header. Never use it for authorization. */
export async function readSession(): Promise<Claims | null> {
  const t = (await cookies()).get(SESSION_COOKIE)?.value; if (!t) return null;
  try { const { payload } = await jwtVerify(t, key(), { audience: "web" }); return payload.sub ? { sub: payload.sub, role: payload.role as WebRole, name: String(payload.name ?? ""), iat: payload.iat } : null; } catch { return null; }
}

/** Authoritative lookup by session claims: re-reads the account and roles from the DB. Null when the account is gone, suspended, or the session predates a password change. */
export async function loadWebUser(sub: string, iat?: number) {
  const [u] = await db.select().from(users).where(and(eq(users.id, sub), isNull(users.deletedAt)));
  if (!u || u.status === "suspended" || sessionRevoked(iat, u.passwordChangedAt)) return null;
  const rs = (await db.select({ n: roles.name }).from(userRoles).innerJoin(roles, eq(roles.id, userRoles.roleId)).where(eq(userRoles.userId, u.id))).map((r) => r.n);
  return { user: u, roles: rs };
}
/** Never redirects, so route handlers can use it. */
export async function currentUser() { const s = await readSession(); return s ? loadWebUser(s.sub, s.iat) : null; }
/** For protected pages and actions: redirects to login, or to the user's own home when the role does not match. */
export async function requireUser(role?: WebRole) {
  const c = await currentUser(); if (!c) redirect("/login?error=unavailable");
  if (role && !c.roles.includes(role)) redirect(homeFor(c.roles.find((r) => ["buyer", "seller", "dealer"].includes(r)) ?? "buyer"));
  return c;
}
