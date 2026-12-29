import type { Metadata } from "next";
import Link from "next/link";
import { VerifyEmailForm } from "@/components/AuthForms";
export const metadata: Metadata = { title: "Confirm email", robots: { index: false }, referrer: "no-referrer" };
/** The link only shows a button; the token is consumed by a POST, so email scanners that pre-fetch links cannot burn it. */
export default async function VerifyEmail({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const token = (await searchParams).token ?? "";
  if (!/^[a-f0-9]{64}$/.test(token)) return <div className="mx-auto my-10 max-w-md rounded-2xl border bg-white p-8"><h1 className="mb-2 text-2xl font-bold">Link not valid</h1><p className="text-sm text-slate-600">This confirmation link is invalid or has expired. Log in and request a new one from your dashboard. <Link href="/login" className="font-semibold text-brand-dark underline">Log in</Link></p></div>;
  return <VerifyEmailForm token={token} />;
}
