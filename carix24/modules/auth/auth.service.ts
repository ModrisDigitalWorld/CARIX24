import "server-only";
import bcrypt from "bcryptjs";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import { rateLimit } from "@/lib/ratelimit";
import { sendOtpSms } from "@/lib/sms";
import { sendEmail } from "@/lib/email";
import { SITE } from "@/config/site";
import { hashToken } from "./reset-token";
import { issueToken } from "./tokens";
import type { GoogleClaims } from "@/lib/google-core";
import { auditLogs, passwordResetTokens, users, roles, userRoles, sellers, dealers, otpCodes } from "@/db/schema";
import type { RegisterInput } from "./auth.validation";
import { hashOtp, newOtp, otpMatches } from "./otp";
import type { WebRole } from "@/lib/redirect";

const secret = () => process.env.JWT_SECRET!;
const DUMMY = bcrypt.hashSync("not-a-real-password", 12);
const code = (e: unknown) => (e as { code?: string; cause?: { code?: string } })?.code ?? (e as { cause?: { code?: string } })?.cause?.code;

export async function register(input: RegisterInput, ip: string) {
  await rateLimit(`register:${ip}`, 10, 3600);
  const passwordHash = await bcrypt.hash(input.password, 12);
  try {
    return await db.transaction(async (tx) => {
      const [role] = await tx.select().from(roles).where(eq(roles.name, input.role));
      if (!role) throw new Error(`Role "${input.role}" missing. Run npm run db:seed`);
      const [u] = await tx.insert(users).values({ email: input.email, name: input.name, phone: input.phone, passwordHash }).returning();
      await tx.insert(userRoles).values({ userId: u.id, roleId: role.id });
      if (input.role === "seller") await tx.insert(sellers).values({ userId: u.id });
      if (input.role === "dealer") await tx.insert(dealers).values({ userId: u.id, businessName: input.businessName! });
      return { id: u.id, name: u.name, role: input.role as WebRole };
    });
  } catch (e) {
    if (code(e) === "23505") throw new HttpError(409, "An account with this email or mobile number already exists");
    throw e;
  }
}

export async function login(email: string, password: string, ip: string) {
  await rateLimit(`login:${ip}`, 20, 900);
  const bad = () => new HttpError(401, "Invalid email or password");
  const [u] = await db.select().from(users).where(and(eq(users.email, email), isNull(users.deletedAt)));
  if (u?.lockedUntil && u.lockedUntil > new Date()) throw new HttpError(429, "Too many failed attempts. Try again in 15 minutes.");
  const ok = await bcrypt.compare(password, u?.passwordHash ?? DUMMY);
  if (!u || !u.passwordHash || !ok) {
    if (u) { const n = u.failedLogins + 1; await db.update(users).set(n >= 5 ? { failedLogins: 0, lockedUntil: new Date(Date.now() + 15 * 60_000) } : { failedLogins: n }).where(eq(users.id, u.id)); }
    throw bad();
  }
  if (u.status === "suspended") throw new HttpError(403, "This account has been suspended. Contact support.");
  const rs = (await db.select({ n: roles.name }).from(userRoles).innerJoin(roles, eq(roles.id, userRoles.roleId)).where(eq(userRoles.userId, u.id))).map((r) => r.n);
  const role = (["buyer", "seller", "dealer"] as const).find((r) => rs.includes(r));
  if (!role) throw bad(); // staff accounts sign in through the admin panel
  await db.update(users).set({ failedLogins: 0, lockedUntil: null }).where(eq(users.id, u.id));
  return { id: u.id, name: u.name, role: role as WebRole };
}

export async function startPhoneVerification(userId: string) {
  await rateLimit(`otp-send:${userId}`, 5, 3600, "Too many codes requested. Try again in an hour.");
  const [u] = await db.select({ phone: users.phone, verified: users.phoneVerifiedAt }).from(users).where(eq(users.id, userId));
  if (!u?.phone) throw new HttpError(400, "No mobile number on this account");
  if (u.verified) throw new HttpError(400, "Mobile number already verified");
  const c = newOtp();
  await db.transaction(async (tx) => {
    await tx.update(otpCodes).set({ consumedAt: new Date() }).where(and(eq(otpCodes.userId, userId), isNull(otpCodes.consumedAt)));
    await tx.insert(otpCodes).values({ userId, codeHash: hashOtp(c, userId, secret()), expiresAt: new Date(Date.now() + 10 * 60_000) });
  });
  await sendOtpSms(u.phone, c);
}

export async function verifyPhone(userId: string, submitted: string) {
  const [row] = await db.select().from(otpCodes).where(and(eq(otpCodes.userId, userId), isNull(otpCodes.consumedAt))).orderBy(desc(otpCodes.createdAt)).limit(1);
  if (!row || row.expiresAt < new Date()) throw new HttpError(400, "Code expired. Request a new one.");
  if (row.attempts >= 5) throw new HttpError(429, "Too many wrong attempts. Request a new code.");
  if (!otpMatches(submitted, userId, secret(), row.codeHash)) {
    await db.update(otpCodes).set({ attempts: row.attempts + 1 }).where(eq(otpCodes.id, row.id));
    throw new HttpError(400, "Incorrect code");
  }
  await db.transaction(async (tx) => {
    await tx.update(otpCodes).set({ consumedAt: new Date() }).where(eq(otpCodes.id, row.id));
    await tx.update(users).set({ phoneVerifiedAt: new Date(), status: "active", updatedAt: new Date() }).where(eq(users.id, userId));
  });
}

const RESET_MINUTES = 30;
/** Always behaves the same from the caller's point of view, so the response never reveals whether an email is registered. */
export async function requestPasswordReset(email: string, ip: string) {
  await rateLimit(`forgot:${ip}`, 10, 3600);
  const [u] = await db.select().from(users).where(and(eq(users.email, email), isNull(users.deletedAt)));
  if (!u || !u.passwordHash || u.status === "suspended") return;
  try { await rateLimit(`forgot-user:${u.id}`, 3, 3600); } catch { return; }
  const token = await issueToken(db, u.id, "reset", RESET_MINUTES);
  await sendEmail({ to: u.email, subject: "Reset your Carix24 password", text: `Hello ${u.name},\n\nUse this link to choose a new password. It works once and expires in ${RESET_MINUTES} minutes:\n\n${SITE.url}/reset-password?token=${token}\n\nIf you did not ask for this, you can ignore this email; your password has not changed.\n\nCarix24` }).catch((e) => console.error("reset email failed", e));
}

export async function resetPassword(token: string, newPassword: string, ip?: string) {
  const passwordHash = await bcrypt.hash(newPassword, 12), invalid = () => new HttpError(400, "This reset link is invalid or has expired");
  const userId = await db.transaction(async (tx) => {
    const [t] = await tx.select().from(passwordResetTokens).where(and(eq(passwordResetTokens.tokenHash, hashToken(token)), inArray(passwordResetTokens.purpose, ["reset", "invite"]), isNull(passwordResetTokens.usedAt))).for("update");
    if (!t || t.expiresAt < new Date()) throw invalid();
    const now = new Date();
    await tx.update(users).set({ passwordHash, passwordChangedAt: now, failedLogins: 0, lockedUntil: null, updatedAt: now, ...(t.purpose === "invite" && { emailVerifiedAt: now }) }).where(eq(users.id, t.userId));
    await tx.update(passwordResetTokens).set({ usedAt: now }).where(and(eq(passwordResetTokens.userId, t.userId), inArray(passwordResetTokens.purpose, ["reset", "invite"]), isNull(passwordResetTokens.usedAt)));
    await tx.insert(auditLogs).values({ actorId: t.userId, action: "user.password_reset", entity: "user", entityId: t.userId, ip });
    return t.userId;
  });
  const [u] = await db.select({ email: users.email, name: users.name }).from(users).where(eq(users.id, userId));
  if (u) void sendEmail({ to: u.email, subject: "Your Carix24 password was changed", text: `Hello ${u.name},\n\nYour password was just changed. If this was not you, contact support immediately.\n\nCarix24` }).catch((e) => console.error("confirmation email failed", e));
}

const VERIFY_HOURS = 24;
export async function sendEmailVerification(userId: string) {
  await rateLimit(`verify-email:${userId}`, 5, 60, "Too many verification emails requested. Try again in an hour.");
  const [u] = await db.select({ email: users.email, name: users.name, verified: users.emailVerifiedAt }).from(users).where(eq(users.id, userId));
  if (!u) throw new HttpError(404, "Account not found"); if (u.verified) throw new HttpError(400, "Your email address is already verified");
  const token = await issueToken(db, userId, "verify_email", VERIFY_HOURS * 60);
  await sendEmail({ to: u.email, subject: "Confirm your Carix24 email address", text: `Hello ${u.name},\n\nConfirm your email address using this link (valid for ${VERIFY_HOURS} hours):\n\n${SITE.url}/verify-email?token=${token}\n\nCarix24` }).catch((e) => console.error("verification email failed", e));
}
export async function verifyEmail(token: string) {
  return db.transaction(async (tx) => {
    const [t] = await tx.select().from(passwordResetTokens).where(and(eq(passwordResetTokens.tokenHash, hashToken(token)), eq(passwordResetTokens.purpose, "verify_email"), isNull(passwordResetTokens.usedAt))).for("update");
    if (!t || t.expiresAt < new Date()) throw new HttpError(400, "This confirmation link is invalid or has expired");
    const now = new Date();
    await tx.update(users).set({ emailVerifiedAt: now, updatedAt: now }).where(eq(users.id, t.userId));
    await tx.update(passwordResetTokens).set({ usedAt: now }).where(and(eq(passwordResetTokens.userId, t.userId), eq(passwordResetTokens.purpose, "verify_email"), isNull(passwordResetTokens.usedAt)));
    return t.userId;
  });
}

/** Signs in (or creates) an account from verified Google claims. An unverified local account with the same email is never trusted: its password is removed. */
export async function signInWithGoogle(c: GoogleClaims, role: "buyer" | "seller" = "buyer") {
  if (!c.emailVerified) throw new HttpError(401, "Your Google email address is not verified");
  let [u] = await db.select().from(users).where(and(eq(users.googleSub, c.sub), isNull(users.deletedAt)));
  if (!u) {
    [u] = await db.select().from(users).where(and(eq(users.email, c.email), isNull(users.deletedAt)));
    if (u) {
      const now = new Date(), patch: Partial<typeof users.$inferInsert> = { googleSub: c.sub, updatedAt: now };
      if (!u.emailVerifiedAt) { patch.emailVerifiedAt = now; if (u.passwordHash) { patch.passwordHash = null; patch.passwordChangedAt = now; } }
      await db.update(users).set(patch).where(eq(users.id, u.id));
      if (patch.passwordHash === null) await db.insert(auditLogs).values({ actorId: u.id, action: "user.google_link_cleared_unverified_password", entity: "user", entityId: u.id });
      u = { ...u, ...patch } as typeof u;
    } else {
      u = await db.transaction(async (tx) => {
        const [r] = await tx.select().from(roles).where(eq(roles.name, role)); if (!r) throw new Error(`Role "${role}" missing. Run npm run db:seed`);
        const [n] = await tx.insert(users).values({ email: c.email, name: c.name, googleSub: c.sub, emailVerifiedAt: new Date(), status: "active" }).returning();
        await tx.insert(userRoles).values({ userId: n.id, roleId: r.id }); if (role === "seller") await tx.insert(sellers).values({ userId: n.id }); return n;
      });
    }
  }
  if (u.status === "suspended") throw new HttpError(403, "This account has been suspended. Contact support.");
  const rs = (await db.select({ n: roles.name }).from(userRoles).innerJoin(roles, eq(roles.id, userRoles.roleId)).where(eq(userRoles.userId, u.id))).map((r) => r.n);
  const web = (["buyer", "seller", "dealer"] as const).find((r) => rs.includes(r)); if (!web) throw new HttpError(403, "Staff accounts sign in through the admin panel");
  return { id: u.id, name: u.name, role: web as WebRole };
}

export async function setPhone(userId: string, phone: string) {
  if (!/^[6-9]\d{9}$/.test(phone)) throw new HttpError(422, "Enter a valid 10-digit Indian mobile number");
  try { const r = await db.update(users).set({ phone, phoneVerifiedAt: null, updatedAt: new Date() }).where(eq(users.id, userId)).returning({ id: users.id }); if (!r.length) throw new HttpError(404, "Account not found"); }
  catch (e) { if (e instanceof HttpError) throw e; if (code(e) === "23505") throw new HttpError(409, "That mobile number is already used by another account"); throw e; }
}
