import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "./db";
import { HttpError } from "./api";
import { sessionRevoked } from "./session-valid";
import { isStaffRole } from "./roles";
import { users, userRoles, roles, rolePermissions, permissions } from "@/db/schema";

const secret = () => { const s = process.env.JWT_SECRET; if (!s || s.length < 32) throw new Error("JWT_SECRET must be at least 32 chars"); return new TextEncoder().encode(s); };
export const signToken = (sub: string) => new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setAudience("admin").setSubject(sub).setIssuedAt().setExpirationTime("8h").sign(secret());

export interface Actor { id: string; role: string; permissions: string[] }

/** Loads an admin actor from the DB; throws 403 if suspended, deleted or not staff. */
export async function loadAdminActor(sub: string, iat?: number): Promise<Actor> {
  const [u] = await db.select({ status: users.status, changed: users.passwordChangedAt }).from(users).where(and(eq(users.id, sub), isNull(users.deletedAt)));
  if (!u || u.status === "suspended") throw new HttpError(403, "Account unavailable");
  if (iat !== undefined && sessionRevoked(iat, u.changed)) throw new HttpError(401, "Please log in again");
  const rows = await db.select({ role: roles.name, perm: permissions.key }).from(userRoles)
    .innerJoin(roles, eq(roles.id, userRoles.roleId))
    .leftJoin(rolePermissions, eq(rolePermissions.roleId, roles.id))
    .leftJoin(permissions, eq(permissions.id, rolePermissions.permissionId))
    .where(eq(userRoles.userId, sub));
  const staffRoles = rows.map((r) => r.role).filter(isStaffRole), role = staffRoles.find((r) => r === "super_admin") ?? staffRoles.find((r) => r === "admin") ?? staffRoles.find((r) => r === "staff") ?? staffRoles[0];
  if (!role) throw new HttpError(403, "Admin access required");
  return { id: sub, role, permissions: [...new Set(rows.map((r) => r.perm).filter(Boolean) as string[])] };
}

/** Verifies the JWT, re-reads status and permissions from the DB (suspension and role changes apply immediately). */
export async function requirePermission(req: Request, permission: string): Promise<Actor> {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) throw new HttpError(401, "Authentication required");
  let sub: string | undefined, iat: number | undefined;
  try { const { payload } = await jwtVerify(token, secret(), { audience: "admin" }); sub = payload.sub; iat = payload.iat; } catch { throw new HttpError(401, "Invalid or expired token"); }
  if (!sub) throw new HttpError(401, "Invalid token");
  const actor = await loadAdminActor(sub, iat);
  if (actor.role !== "super_admin" && !actor.permissions.includes(permission)) throw new HttpError(403, "You do not have permission for this action");
  return actor;
}
