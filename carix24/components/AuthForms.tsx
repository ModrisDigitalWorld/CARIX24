// "use client";
// import { keepForm } from "@/lib/keep-form";
// import { useActionState, useState } from "react";
// import Link from "next/link";
// import { savePhoneAction, verifyEmailAction, resendEmailVerificationAction, forgotPasswordAction, loginAction, registerAction, resendOtpAction, resetPasswordAction, verifyPhoneAction, type FormState } from "@/app/actions/auth";

// const init: FormState = {};
// const inp = "w-full rounded-lg border px-3 py-2";
// const Msg = ({ s }: { s: FormState }) => <>{s.error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{s.error}</p>}{s.info && <p className="rounded-lg bg-green-50 p-2 text-sm text-green-800">{s.info}</p>}</>;
// const Btn = ({ pending, children }: { pending: boolean; children: React.ReactNode }) => <button disabled={pending} className="w-full rounded-lg bg-brand py-2.5 font-semibold text-white hover:bg-brand-dark disabled:opacity-60">{pending ? "Please wait…" : children}</button>;
// const Card = ({ title, children }: { title: string; children: React.ReactNode }) => <div className="mx-auto my-10 w-full max-w-md space-y-4 rounded-2xl border bg-white p-8 shadow-sm"><h1 className="text-2xl font-bold">{title}</h1>{children}</div>;

// const GoogleBtn = ({ href }: { href: string }) => <a href={href} className="block rounded-lg border bg-white py-2.5 text-center font-semibold hover:bg-slate-50" data-testid="google-signin">Continue with Google</a>;
// export function LoginForm({ next, notice, google }: { next: string; notice?: string; google?: boolean }) {
//   const [s, action, pending] = useActionState(loginAction, init);
//   return (<Card title="Log in"><form onSubmit={keepForm(action)} className="space-y-3"><input type="hidden" name="next" value={next} />
//     {notice && <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-800">{notice}</p>}<Msg s={s} />
//     <input name="email" type="email" required autoComplete="email" placeholder="Email" className={inp} /><input name="password" type="password" required autoComplete="current-password" placeholder="Password" className={inp} />
//     <Btn pending={pending}>Log in</Btn>{google && <GoogleBtn href={`/api/auth/google${next ? `?next=${encodeURIComponent(next)}` : ""}`} />}<p className="text-right text-sm"><Link href="/forgot-password" className="text-brand-dark underline">Forgot password?</Link></p></form><p className="text-sm text-slate-600">New to Carix24? <Link href="/register" className="font-semibold text-brand-dark">Create an account</Link></p></Card>);
// }
// export function RegisterForm({ google }: { google?: boolean }) {
//   const [s, action, pending] = useActionState(registerAction, init); const [role, setRole] = useState("buyer");
//   return (<Card title="Create your account"><form onSubmit={keepForm(action)} className="space-y-3"><Msg s={s} />
//     <fieldset className="flex gap-3 text-sm"><legend className="sr-only">I want to</legend>{[["buyer", "Buy a car"], ["seller", "Sell my car"], ["dealer", "List as a dealer"]].map(([v, l]) => <label key={v} className="flex items-center gap-1"><input type="radio" name="role" value={v} checked={role === v} onChange={() => setRole(v)} className="accent-green-600" />{l}</label>)}</fieldset>
//     <input name="name" required autoComplete="name" placeholder="Full name" className={inp} />
//     {role === "dealer" && <input name="businessName" required placeholder="Dealership name" className={inp} />}
//     <input name="email" type="email" required autoComplete="email" placeholder="Email" className={inp} /><input name="phone" inputMode="numeric" maxLength={10} required autoComplete="tel-national" placeholder="10-digit mobile number" className={inp} />
//     <input name="password" type="password" required autoComplete="new-password" placeholder="Password (10+ characters, letters and numbers)" className={inp} />
//     <Btn pending={pending}>Create account</Btn>{google && role !== "dealer" && <GoogleBtn href={`/api/auth/google?role=${role === "seller" ? "seller" : "buyer"}`} />}</form><p className="text-sm text-slate-600">Already registered? <Link href="/login" className="font-semibold text-brand-dark">Log in</Link></p></Card>);
// }
// export function VerifyForm({ phoneHint }: { phoneHint: string }) {
//   const [s, action, pending] = useActionState(verifyPhoneAction, init); const [r, resend, rp] = useActionState(resendOtpAction, init);
//   return (<Card title="Verify your mobile number"><p className="text-sm text-slate-600">Enter the 6-digit code we sent to {phoneHint}.</p>
//     <form onSubmit={keepForm(action)} className="space-y-3"><Msg s={s} /><input name="code" inputMode="numeric" maxLength={6} required autoComplete="one-time-code" placeholder="••••••" className={`${inp} text-center text-xl tracking-widest`} /><Btn pending={pending}>Verify</Btn></form>
//     <form onSubmit={keepForm(resend)}><Msg s={r} /><button disabled={rp} className="text-sm font-semibold text-brand-dark underline disabled:opacity-60">Resend code</button></form></Card>);
// }

// export function ForgotForm() {
//   const [s, action, pending] = useActionState(forgotPasswordAction, init);
//   return (<Card title="Reset your password"><form onSubmit={keepForm(action)} className="space-y-3"><Msg s={s} /><input name="email" type="email" required autoComplete="email" placeholder="Your account email" className={inp} /><Btn pending={pending}>Send reset link</Btn></form><p className="text-sm"><Link href="/login" className="font-semibold text-brand-dark">Back to log in</Link></p></Card>);
// }
// export function ResetForm({ token }: { token: string }) {
//   const [s, action, pending] = useActionState(resetPasswordAction, init);
//   return (<Card title="Choose a new password"><form onSubmit={keepForm(action)} className="space-y-3"><input type="hidden" name="token" value={token} /><Msg s={s} />
//     <input name="password" type="password" required autoComplete="new-password" placeholder="New password (10+ characters, letters and numbers)" className={inp} /><input name="confirm" type="password" required autoComplete="new-password" placeholder="Repeat the new password" className={inp} /><Btn pending={pending}>Update password</Btn></form></Card>);
// }

// export function VerifyEmailForm({ token }: { token: string }) {
//   const [s, action, pending] = useActionState(verifyEmailAction, init);
//   if (s.info) return <Card title="Email confirmed"><p className="rounded-lg bg-green-50 p-3 text-sm text-green-800">{s.info}</p><Link href="/login" className="font-semibold text-brand-dark underline">Continue to your account</Link></Card>;
//   return (<Card title="Confirm your email address"><form onSubmit={keepForm(action)} className="space-y-3"><input type="hidden" name="token" value={token} /><Msg s={s} /><p className="text-sm text-slate-600">Press the button to confirm this email address for your Carix24 account.</p><Btn pending={pending}>Confirm email</Btn></form></Card>);
// }
// export function ResendVerification() {
//   const [s, action, pending] = useActionState(resendEmailVerificationAction, init);
//   return (<form onSubmit={keepForm(action)} className="inline"><button disabled={pending} className="font-semibold underline disabled:opacity-60">{pending ? "Sending…" : "Send a new link"}</button>{s.info && <span className="ml-2 text-green-800">{s.info}</span>}{s.error && <span className="ml-2 text-red-700">{s.error}</span>}</form>);
// }
// export function PhoneForm() {
//   const [s, action, pending] = useActionState(savePhoneAction, init);
//   return (<Card title="Add your mobile number"><p className="text-sm text-slate-600">We will send a 6-digit code to confirm it.</p><form onSubmit={keepForm(action)} className="space-y-3"><Msg s={s} /><input name="phone" inputMode="numeric" maxLength={10} required autoComplete="tel-national" placeholder="10-digit mobile number" className={inp} /><Btn pending={pending}>Send code</Btn></form></Card>);
// }




"use client";

import { keepForm } from "@/lib/keep-form";
import { useActionState, useId, useState } from "react";
import Link from "next/link";
import {
  savePhoneAction,
  verifyEmailAction,
  resendEmailVerificationAction,
  forgotPasswordAction,
  loginAction,
  registerAction,
  resendOtpAction,
  resetPasswordAction,
  verifyPhoneAction,
  type FormState,
} from "@/app/actions/auth";

const init: FormState = {};

const inp =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

const lbl = "mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-600";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={lbl}>
        {label}
      </label>
      {/* Attach id via wrapper or pass directly */}
      <div className="[&_input]:id-ready" data-field-id={id}>
        {children}
      </div>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function Msg({ s }: { s: FormState }) {
  if (!s.error && !s.info) return null;
  return (
    <div className="space-y-2">
      {s.error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          {s.error}
        </p>
      )}
      {s.info && (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800"
        >
          {s.info}
        </p>
      )}
    </div>
  );
}

function Btn({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark focus:outline-none focus:ring-2 focus:ring-brand/30 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending && (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
        />
      )}
      {pending ? "Please wait…" : children}
    </button>
  );
}

function Divider({ text = "or" }: { text?: string }) {
  return (
    <div className="relative my-4 flex items-center">
      <div className="flex-grow border-t border-slate-200" />
      <span className="mx-3 text-xs font-medium uppercase tracking-wider text-slate-400">
        {text}
      </span>
      <div className="flex-grow border-t border-slate-200" />
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.5-1.14 2.77-2.4 3.62v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.87z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.94-2.91l-3.88-3.01c-1.08.72-2.45 1.16-4.06 1.16-3.13 0-5.78-2.11-6.73-4.96H1.26v3.1C3.24 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.28V6.62H1.26A11.98 11.98 0 0 0 0 12c0 1.93.46 3.76 1.26 5.38l4.01-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.24 2.7 1.26 6.62l4.01 3.1c.95-2.85 3.6-4.97 6.73-4.97z"
      />
    </svg>
  );
}

function GoogleBtn({ href }: { href: string }) {
  return (
    <a
      href={href}
      data-testid="google-signin"
      className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300"
    >
      <GoogleIcon />
      Continue with Google
    </a>
  );
}

function Card({
  title,
  subtitle,
  footer,
  children,
}: {
  title: string;
  subtitle?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto my-10 w-full max-w-md px-4">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-7 shadow-sm sm:p-8">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brand-dark"
          >
            {/* <span className="h-2 w-2 rounded-full bg-brand " /> */}
            Carix24
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 ">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
          )}
        </div>
        <div className="space-y-4">{children}</div>
        {footer && (
          <div className="mt-6 border-t border-slate-100 pt-5 text-sm text-slate-600">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function LoginForm({
  next,
  notice,
  google,
}: {
  next: string;
  notice?: string;
  google?: boolean;
}) {
  const [s, action, pending] = useActionState(loginAction, init);
  const emailId = useId();
  const passId = useId();

  return (
    <Card
      title="Log in"
      subtitle="Welcome back. Sign in to manage listings or saved cars."
      footer={
        <p className="ml-16">
          New to Carix24?{" "}
          <Link
            href="/register"
            className="font-semibold text-brand-dark hover:underline "
          >
            Create an account
          </Link>
          
        </p>
      }
    >
      <form onSubmit={keepForm(action)} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        {notice && (
          <p
            role="status"
            className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900"
          >
            {notice}
          </p>
        )}
        <Msg s={s} />

        <div>
          <label htmlFor={emailId} className={lbl}>
            Email
          </label>
          <input
            id={emailId}
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            className={inp}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor={passId} className="text-xs font-medium uppercase tracking-wide text-slate-600">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-brand-dark hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <input
            id={passId}
            name="password"
            type="password"
            required
            autoComplete="current-password"
            placeholder="••••••••••"
            className={inp}
          />
        </div>

        <Btn pending={pending}>Log in</Btn>
      
        {google && (
          <>
            <Divider />
            <GoogleBtn
              href={`/api/auth/google${next ? `?next=${encodeURIComponent(next)}` : ""}`}
            />
          </>
        )}
      </form>
      <p className="mt-6 text-center text-xs text-gray-500">
          Authorized Persons Only. All the login and all activity are monitored.
        </p>
    </Card>
  );
}

const ROLES = [
  ["buyer", "Buy a car"],
  ["seller", "Sell my car"],
  ["dealer", "Dealer"],
] as const;

export function RegisterForm({ google }: { google?: boolean }) {
  const [s, action, pending] = useActionState(registerAction, init);
  const [role, setRole] = useState<string>("buyer");
  const nameId = useId();
  const bizId = useId();
  const emailId = useId();
  const phoneId = useId();
  const passId = useId();

  return (
    <Card
      title="Create Your Carix24 Account"
      subtitle="Join Carix24 as a Buyer, Private Seller, or Dealership."
      footer={
        <p>
          Already registered?{" "}
          <Link
            href="/login"
            className="font-semibold text-brand-dark hover:underline"
          >
            Log in
          </Link>
        </p>
      }
    >
      <form onSubmit={keepForm(action)} className="space-y-4">
        <Msg s={s} />

        <fieldset className="space-y-1.5">
          <legend className={lbl}>I want to</legend>
          <div className="grid grid-cols-3 gap-2">
            {ROLES.map(([v, l]) => {
              const active = role === v;
              return (
                <label
                  key={v}
                  className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                    active
                      ? "border-brand bg-brand/5 text-brand-dark ring-1 ring-brand"
                      : "border-slate-200 bg-slate-50/60 text-slate-700 hover:border-slate-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={v}
                    checked={active}
                    onChange={() => setRole(v)}
                    className="sr-only"
                  />
                  {l}
                </label>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label htmlFor={nameId} className={lbl}>
            Full name :
          </label>
          <input
            id={nameId}
            name="name"
            required
            autoComplete="name"
            placeholder="Aarav Sharma"
            className={inp}
          />
        </div>

        {role === "dealer" && (
          <div>
            <label htmlFor={bizId} className={lbl}>
              Dealership name :
            </label>
            <input
              id={bizId}
              name="businessName"
              required
              placeholder="Apex Motors"
              className={inp}
            />
          </div>
        )}

        <div>
          <label htmlFor={emailId} className={lbl}>
            Email :
          </label>
          <input
            id={emailId}
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            className={inp}
          />
        </div>

        <div>
          <label htmlFor={phoneId} className={lbl}>
            Mobile number :
          </label>
          <input
            id={phoneId}
            name="phone"
            inputMode="numeric"
            maxLength={10}
            required
            autoComplete="tel-national"
            placeholder="10-digit mobile number"
            className={inp}
          />
        </div>

        <div>
          <label htmlFor={passId} className={lbl}>
            Password :
          </label>
          <input
            id={passId}
            name="password"
            type="password"
            required
            autoComplete="new-password"
            placeholder="••••••••••"
            className={inp}
          />
          <p className="mt-1 text-xs text-slate-500">
            At least 10 characters, including letters,numbers and special characters.
          </p>
        </div>

        <Btn pending={pending}>Create account</Btn>

        {google && role !== "dealer" && (
          <>
            <Divider />
            <GoogleBtn
              href={`/api/auth/google?role=${role === "seller" ? "seller" : "buyer"}`}
            />
          </>
        )}
      </form>
    </Card>
  );
}

export function VerifyForm({ phoneHint }: { phoneHint: string }) {
  const [s, action, pending] = useActionState(verifyPhoneAction, init);
  const [r, resend, rp] = useActionState(resendOtpAction, init);
  const codeId = useId();

  return (
    <Card
      title="Verify your mobile number"
      subtitle={`Enter the 6-digit code we sent to ${phoneHint}.`}
    >
      <form onSubmit={keepForm(action)} className="space-y-4">
        <Msg s={s} />
        <div>
          <label htmlFor={codeId} className={lbl}>
            Verification code
          </label>
          <input
            id={codeId}
            name="code"
            inputMode="numeric"
            maxLength={6}
            required
            autoComplete="one-time-code"
            placeholder="••••••"
            className={`${inp} text-center font-mono text-2xl tracking-[0.45em]`}
          />
        </div>
        <Btn pending={pending}>Verify</Btn>
      </form>

      <form
        onSubmit={keepForm(resend)}
        className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4"
      >
        <button
          type="submit"
          disabled={rp}
          className="text-sm font-semibold text-brand-dark hover:underline disabled:opacity-60"
        >
          {rp ? "Sending…" : "Resend code"}
        </button>
        <Msg s={r} />
      </form>
    </Card>
  );
}

export function ForgotForm() {
  const [s, action, pending] = useActionState(forgotPasswordAction, init);
  const emailId = useId();

  return (
    <Card
      title="Reset your password"
      subtitle="We’ll email you a link to choose a new password."
      footer={
        <Link
          href="/login"
          className="font-semibold text-brand-dark hover:underline"
        >
          Back to log in
        </Link>
      }
    >
      <form onSubmit={keepForm(action)} className="space-y-4">
        <Msg s={s} />
        <div>
          <label htmlFor={emailId} className={lbl}>
            Account email
          </label>
          <input
            id={emailId}
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            className={inp}
          />
        </div>
        <Btn pending={pending}>Send reset link</Btn>
      </form>
    </Card>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [s, action, pending] = useActionState(resetPasswordAction, init);
  const passId = useId();
  const confirmId = useId();

  return (
    <Card
      title="Choose a new password"
      subtitle="Use at least 10 characters with letters and numbers."
    >
      <form onSubmit={keepForm(action)} className="space-y-4">
        <input type="hidden" name="token" value={token} />
        <Msg s={s} />
        <div>
          <label htmlFor={passId} className={lbl}>
            New password
          </label>
          <input
            id={passId}
            name="password"
            type="password"
            required
            autoComplete="new-password"
            placeholder="••••••••••"
            className={inp}
          />
        </div>
        <div>
          <label htmlFor={confirmId} className={lbl}>
            Repeat new password
          </label>
          <input
            id={confirmId}
            name="confirm"
            type="password"
            required
            autoComplete="new-password"
            placeholder="••••••••••"
            className={inp}
          />
        </div>
        <Btn pending={pending}>Update password</Btn>
      </form>
    </Card>
  );
}

export function VerifyEmailForm({ token }: { token: string }) {
  const [s, action, pending] = useActionState(verifyEmailAction, init);

  if (s.info) {
    return (
      <Card title="Email confirmed">
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800"
        >
          {s.info}
        </p>
        <Link
          href="/login"
          className="inline-flex w-full items-center justify-center rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
        >
          Continue to your account
        </Link>
      </Card>
    );
  }

  return (
    <Card
      title="Confirm your email address"
      subtitle="Confirm this email address for your Carix24 account."
    >
      <form onSubmit={keepForm(action)} className="space-y-4">
        <input type="hidden" name="token" value={token} />
        <Msg s={s} />
        <Btn pending={pending}>Confirm email</Btn>
      </form>
    </Card>
  );
}

export function ResendVerification() {
  const [s, action, pending] = useActionState(resendEmailVerificationAction, init);

  return (
    <form onSubmit={keepForm(action)} className="inline-flex flex-wrap items-center gap-2">
      <button
        type="submit"
        disabled={pending}
        className="text-sm font-semibold text-brand-dark underline underline-offset-2 hover:text-brand disabled:opacity-60"
      >
        {pending ? "Sending…" : "Send a new link"}
      </button>
      {s.info && (
        <span role="status" className="text-xs font-medium text-emerald-800">
          {s.info}
        </span>
      )}
      {s.error && (
        <span role="alert" className="text-xs font-medium text-red-700">
          {s.error}
        </span>
      )}
    </form>
  );
}

export function PhoneForm() {
  const [s, action, pending] = useActionState(savePhoneAction, init);
  const phoneId = useId();

  return (
    <Card
      title="Add your mobile number"
      subtitle="We will send a 6-digit code to confirm it."
    >
      <form onSubmit={keepForm(action)} className="space-y-4">
        <Msg s={s} />
        <div>
          <label htmlFor={phoneId} className={lbl}>
            Mobile number
          </label>
          <input
            id={phoneId}
            name="phone"
            inputMode="numeric"
            maxLength={10}
            required
            autoComplete="tel-national"
            placeholder="10-digit mobile number"
            className={inp}
          />
        </div>
        <Btn pending={pending}>Send code</Btn>
      </form>
    </Card>
  );
}