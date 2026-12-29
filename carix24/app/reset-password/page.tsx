import type { Metadata } from "next";
import Link from "next/link";
import { ResetForm } from "@/components/AuthForms";
export const metadata: Metadata = { title: "Reset password", robots: { index: false }, referrer: "no-referrer" };
export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const token = (await searchParams).token ?? "";
  if (!/^[a-f0-9]{64}$/.test(token)) return <div className="mx-auto my-10 max-w-md rounded-2xl border bg-white p-8"><h1 className="mb-2 text-2xl font-bold">Link not valid</h1><p className="text-sm text-slate-600">This reset link is invalid or has expired. <Link href="/forgot-password" className="font-semibold text-brand-dark underline">Request a new one</Link>.</p></div>;
  return <ResetForm token={token} />;
}
