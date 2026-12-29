"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { HttpError } from "@/lib/api";
import { createSession, destroySession, requireUser } from "@/lib/session";
import { homeFor, safeNext } from "@/lib/redirect";
import { forgotBody, loginBody, otpBody, registerBody, resetBody } from "@/modules/auth/auth.validation";
import * as auth from "@/modules/auth/auth.service";

export type FormState = { error?: string; info?: string };
const ip = async () => (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
const fail = (e: unknown): FormState => { if (e instanceof HttpError) return { error: e.message }; console.error(e); return { error: "Something went wrong. Please try again." }; };

export async function registerAction(_: FormState, fd: FormData): Promise<FormState> {
  const p = registerBody.safeParse(Object.fromEntries(fd)); if (!p.success) return { error: p.error.issues[0].message };
  try {
    const u = await auth.register(p.data, await ip());
    await createSession({ sub: u.id, role: u.role, name: u.name });
    await auth.startPhoneVerification(u.id).catch((e) => console.error("otp send failed", e)); // user can resend from the next screen
    await auth.sendEmailVerification(u.id).catch((e) => console.error("verification email failed", e));
  } catch (e) { return fail(e); }
  redirect("/verify-phone");
}
export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const p = loginBody.safeParse(Object.fromEntries(fd)); if (!p.success) return { error: "Enter a valid email and password" };
  let role;
  try { const u = await auth.login(p.data.email, p.data.password, await ip()); await createSession({ sub: u.id, role: u.role, name: u.name }); role = u.role; } catch (e) { return fail(e); }
  redirect(safeNext(String(fd.get("next") ?? ""), homeFor(role)));
}
export async function logoutAction() { await destroySession(); redirect("/"); }
export async function verifyPhoneAction(_: FormState, fd: FormData): Promise<FormState> {
  const p = otpBody.safeParse(Object.fromEntries(fd)); if (!p.success) return { error: p.error.issues[0].message };
  const { user, roles } = await requireUser();
  try { await auth.verifyPhone(user.id, p.data.code); } catch (e) { return fail(e); }
  redirect(homeFor(roles.find((r) => ["buyer", "seller", "dealer"].includes(r)) ?? "buyer"));
}
export async function resendOtpAction(): Promise<FormState> {
  const { user } = await requireUser();
  try { await auth.startPhoneVerification(user.id); return { info: "A new code has been sent." }; } catch (e) { return fail(e); }
}

export async function forgotPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const p = forgotBody.safeParse(Object.fromEntries(fd)); if (!p.success) return { error: p.error.issues[0].message };
  try { await auth.requestPasswordReset(p.data.email, await ip()); } catch (e) { return fail(e); }
  return { info: "If an account exists for that email, we have sent a link to reset the password. It expires in 30 minutes." };
}
export async function resetPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const p = resetBody.safeParse(Object.fromEntries(fd)); if (!p.success) return { error: p.error.issues[0].message };
  try { await auth.resetPassword(p.data.token, p.data.password, await ip()); } catch (e) { return fail(e); }
  redirect("/login?reset=1");
}

export async function verifyEmailAction(_: FormState, fd: FormData): Promise<FormState> {
  const token = String(fd.get("token") ?? ""); if (!/^[a-f0-9]{64}$/.test(token)) return { error: "This confirmation link is invalid or has expired" };
  try { await auth.verifyEmail(token); } catch (e) { return fail(e); }
  return { info: "Your email address is confirmed. Thank you!" };
}
export async function resendEmailVerificationAction(): Promise<FormState> {
  const { user } = await requireUser();
  try { await auth.sendEmailVerification(user.id); return { info: "We sent you a new confirmation link." }; } catch (e) { return fail(e); }
}
export async function savePhoneAction(_: FormState, fd: FormData): Promise<FormState> {
  const { user } = await requireUser();
  try { await auth.setPhone(user.id, String(fd.get("phone") ?? "").trim()); await auth.startPhoneVerification(user.id); } catch (e) { return fail(e); }
  redirect("/verify-phone");
}
