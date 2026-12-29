import { describe, it, expect, beforeAll, beforeEach, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", async () => ({ db: await (await import("./helpers/db")).makeDb() }));
vi.mock("@/lib/email", () => ({ sendEmail: vi.fn(async () => true) }));

import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import * as s from "@/db/schema";
import { HttpError } from "@/lib/api";
import { sendEmail } from "@/lib/email";
import * as auth from "@/modules/auth/auth.service";
import { hashToken, newToken } from "@/modules/auth/reset-token";
import { forgotBody, resetBody } from "@/modules/auth/auth.validation";
import { sessionRevoked } from "@/lib/session-valid";
import { loadWebUser } from "@/lib/session";
import { loadAdminActor } from "@/lib/auth";
import { GET as health } from "@/app/api/health/route";

const mail = vi.mocked(sendEmail);
const code = async (p: Promise<unknown>) => { try { await p; } catch (e) { return e instanceof HttpError ? e.status : 500; } return 0; };
let n = 0; const ip = () => `172.16.0.${++n}`;
const PW = "Sup3rSecret99", NEW = "Br4ndNewPass77";
const tokenFrom = () => /token=([a-f0-9]{64})/.exec(mail.mock.calls.at(-1)![0].text)![1];
async function user(key: string) { await auth.register({ name: key, email: `${key}@x.test`, phone: `9${String(++n).padStart(9, "0")}`, password: PW, role: "buyer" }, ip()); return (await db.select().from(s.users).where(eq(s.users.email, `${key}@x.test`)))[0]; }

beforeAll(async () => { await db.insert(s.roles).values(["buyer"].map((name) => ({ name }))); });
beforeEach(() => mail.mockClear());

describe("password reset", () => {
  it("does nothing visible for unknown or suspended accounts", async () => {
    await auth.requestPasswordReset("nobody@x.test", ip()); expect(mail).not.toHaveBeenCalled();
    const u = await user("susp"); await db.update(s.users).set({ status: "suspended" }).where(eq(s.users.id, u.id)); await auth.requestPasswordReset("susp@x.test", ip()); expect(mail).not.toHaveBeenCalled(); expect(await db.select().from(s.passwordResetTokens)).toHaveLength(0);
  });
  it("emails a link and stores only the token's hash", async () => {
    const u = await user("ann"); await auth.requestPasswordReset("ann@x.test", ip()); expect(mail).toHaveBeenCalledTimes(1); expect(mail.mock.calls[0][0]).toMatchObject({ to: "ann@x.test", subject: "Reset your Carix24 password" });
    const t = tokenFrom(), [row] = await db.select().from(s.passwordResetTokens).where(eq(s.passwordResetTokens.userId, u.id)); expect(row.tokenHash).toBe(hashToken(t)); expect(row.tokenHash).not.toBe(t); expect(row.expiresAt.getTime()).toBeGreaterThan(Date.now() + 25 * 60_000);
  });
  it("changes the password, clears the lockout, ends old sessions, and works only once", async () => {
    const u = await user("bob"); for (let i = 0; i < 5; i++) await code(auth.login("bob@x.test", "wrong-password-1", ip())); expect(await code(auth.login("bob@x.test", PW, ip()))).toBe(429);
    await auth.requestPasswordReset("bob@x.test", ip()); const t = tokenFrom(); await auth.requestPasswordReset("bob@x.test", ip()); const t2 = tokenFrom();
    await auth.resetPassword(t, NEW, "1.2.3.4");
    const [after] = await db.select().from(s.users).where(eq(s.users.id, u.id)); expect(after.failedLogins).toBe(0); expect(after.lockedUntil).toBeNull(); expect(after.passwordChangedAt).not.toBeNull();
    expect((await auth.login("bob@x.test", NEW, ip())).role).toBe("buyer"); expect(await code(auth.login("bob@x.test", PW, ip()))).toBe(401);
    expect(await code(auth.resetPassword(t, "An0therPass12"))).toBe(400); expect(await code(auth.resetPassword(t2, "An0therPass12"))).toBe(400);
    expect(sessionRevoked(Math.floor(after.passwordChangedAt!.getTime() / 1000) - 60, after.passwordChangedAt)).toBe(true); expect(sessionRevoked(Math.floor(Date.now() / 1000) + 1, after.passwordChangedAt)).toBe(false);
    expect((await db.select().from(s.auditLogs).where(eq(s.auditLogs.entityId, u.id))).map((a) => a.action)).toContain("user.password_reset");
    await vi.waitFor(() => expect(mail.mock.calls.some((c) => c[0].subject === "Your Carix24 password was changed")).toBe(true));
  });
  it("rejects expired, garbage and unknown tokens without touching the password", async () => {
    await user("cat"); await auth.requestPasswordReset("cat@x.test", ip()); const t = tokenFrom();
    await db.update(s.passwordResetTokens).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(s.passwordResetTokens.tokenHash, hashToken(t)));
    expect(await code(auth.resetPassword(t, NEW))).toBe(400); expect(await code(auth.resetPassword("nope", NEW))).toBe(400); expect(await code(auth.resetPassword(newToken(), NEW))).toBe(400);
    expect((await auth.login("cat@x.test", PW, ip())).role).toBe("buyer");
  });
  it("limits requests per account (silently) and per IP (429)", async () => {
    await user("dan"); for (let i = 0; i < 4; i++) await auth.requestPasswordReset("dan@x.test", ip()); expect(mail).toHaveBeenCalledTimes(3);
    const same = "198.51.100.7"; for (let i = 0; i < 10; i++) await auth.requestPasswordReset("nobody@x.test", same); expect(await code(auth.requestPasswordReset("nobody@x.test", same))).toBe(429);
  });
  it("validates the forms", () => {
    expect(forgotBody.safeParse({ email: "bad" }).success).toBe(false); const t = newToken();
    expect(resetBody.safeParse({ token: t, password: NEW, confirm: NEW }).success).toBe(true); expect(resetBody.safeParse({ token: t, password: NEW, confirm: "different1234" }).success).toBe(false);
    expect(resetBody.safeParse({ token: t, password: "short1", confirm: "short1" }).success).toBe(false); expect(resetBody.safeParse({ token: "abc", password: NEW, confirm: NEW }).success).toBe(false);
  });
});
describe("sessions after a password reset", () => {
  const now = () => Math.floor(Date.now() / 1000);
  it("website sessions issued before the change stop working; new ones and suspended accounts behave", async () => {
    const u = await user("eve"), before = now() - 120; expect((await loadWebUser(u.id, before))?.user.email).toBe("eve@x.test");
    await auth.requestPasswordReset("eve@x.test", ip()); await auth.resetPassword(tokenFrom(), NEW);
    expect(await loadWebUser(u.id, before)).toBeNull(); expect(await loadWebUser(u.id, undefined)).toBeNull(); expect((await loadWebUser(u.id, now() + 1))?.roles).toEqual(["buyer"]);
    await db.update(s.users).set({ status: "suspended" }).where(eq(s.users.id, u.id)); expect(await loadWebUser(u.id, now() + 1)).toBeNull();
  });
  it("admin tokens issued before the change are rejected with 401", async () => {
    const u = await user("fay"); await db.insert(s.roles).values({ name: "admin" }).onConflictDoNothing(); const [r] = await db.select().from(s.roles).where(eq(s.roles.name, "admin")); await db.insert(s.userRoles).values({ userId: u.id, roleId: r.id });
    expect((await loadAdminActor(u.id, now() - 120)).role).toBe("admin"); await auth.requestPasswordReset("fay@x.test", ip()); await auth.resetPassword(tokenFrom(), NEW);
    expect(await code(loadAdminActor(u.id, now() - 120))).toBe(401); expect((await loadAdminActor(u.id, now() + 1)).role).toBe("admin");
  });
});
describe("row level security", () => {
  it("is enabled on every table in the public schema", async () => {
    const r: any = await db.execute(sql`select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity order by 1`);
    const missing = (Array.isArray(r) ? r : r.rows).map((x: { relname: string }) => x.relname); expect(missing, `Tables without RLS: ${missing.join(", ")}. Add ENABLE ROW LEVEL SECURITY to your migration.`).toEqual([]);
  });
  it("covers a realistic number of tables", async () => { const r: any = await db.execute(sql`select count(*)::int as n from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity`); expect((Array.isArray(r) ? r : r.rows)[0].n).toBeGreaterThanOrEqual(30); });
});
describe("health endpoint", () => {
  it("reports ok when the database answers", async () => { const res = await health(); expect(res.status).toBe(200); expect(await res.json()).toEqual({ status: "ok" }); expect(res.headers.get("cache-control")).toBe("no-store"); });
  it("reports degraded (503) without leaking details when it does not", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {}); vi.spyOn(db, "execute").mockRejectedValueOnce(new Error("password authentication failed for user postgres at 10.0.0.5"));
    const res = await health(); expect(res.status).toBe(503); const body = JSON.stringify(await res.json()); expect(body).toBe('{"status":"degraded"}'); err.mockRestore();
  });
});
