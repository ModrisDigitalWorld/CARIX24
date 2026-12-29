import Link from "next/link";
import { ResendVerification } from "./AuthForms";
import type { users } from "@/db/schema";
export default function DashboardShell({ title, user, children }: { title: string; user: typeof users.$inferSelect; children?: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-1 text-2xl font-bold">{title}</h1><p className="mb-6 text-slate-600">Welcome, {user.name}.</p>
      {!user.emailVerifiedAt && <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm" data-testid="email-banner">Please confirm your email address (required to submit listings). <ResendVerification /></div>}
      {!user.phoneVerifiedAt && <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">Your mobile number is not verified yet. <Link href="/verify-phone" className="font-semibold underline">Verify now</Link></div>}
      <dl className="grid gap-4 rounded-2xl border bg-white p-6 sm:grid-cols-2">
        <div><dt className="text-xs uppercase text-slate-500">Email</dt><dd>{user.email}</dd></div><div><dt className="text-xs uppercase text-slate-500">Mobile</dt><dd>{user.phone} {user.phoneVerifiedAt ? "✓ verified" : ""}</dd></div>
        <div><dt className="text-xs uppercase text-slate-500">Account status</dt><dd className="capitalize">{user.status}</dd></div>
      </dl>{children}
    </div>
  );
}
