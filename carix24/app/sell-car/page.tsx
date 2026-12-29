import type { Metadata } from "next";
import { withSeo } from "@/lib/seo";
import Link from "next/link";
import { createDraftAction } from "@/app/actions/sell";
import { readSession } from "@/lib/session";
export async function generateMetadata(): Promise<Metadata> { return withSeo("/sell-car", { title: "Sell Your Car Online", description: "List your used car on Carix24. We review it, find buyers and coordinate the deal. Your contact details stay private.", alternates: { canonical: "/sell-car" } }); }
export const dynamic = "force-dynamic";
const steps = [["Tell us about your car", "Brand, model, year, kilometres, ownership and price."], ["Add photos and documents", "Front, rear, sides, interior, dashboard and your RC."], ["We review it", "Our team checks details, documents and photos before it goes live."], ["We handle buyers", "Test drives and offers are coordinated by us; your number stays private."]];
export default async function SellCar({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const [s, sp] = await Promise.all([readSession(), searchParams]); const canSell = s?.role === "seller" || s?.role === "dealer";
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold">Sell your car with Carix24</h1><p className="mt-2 text-slate-600">List for free. We review every car, bring buyers and coordinate the deal.</p>
      <ol className="mt-6 grid gap-4 sm:grid-cols-2">{steps.map(([h, p], i) => <li key={h} className="rounded-2xl border bg-white p-5"><span className="text-2xl font-bold text-brand">{i + 1}</span><h2 className="font-bold">{h}</h2><p className="text-sm text-slate-600">{p}</p></li>)}</ol>
      <div className="mt-8 rounded-2xl border bg-white p-6 text-center">
        {sp.notice === "role" && <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Your account is a buyer account. Create a seller or dealer account to list cars.</p>}
        {!s ? <><p className="mb-3">Create a seller or dealer account to get started.</p><Link href="/register" className="rounded-lg bg-brand px-6 py-2.5 font-semibold text-white">Create account</Link> <Link href="/login?next=/sell-car" className="ml-2 font-semibold text-brand-dark underline">Log in</Link></>
          : canSell ? <form action={createDraftAction}><button className="rounded-lg bg-brand px-8 py-3 font-semibold text-white hover:bg-brand-dark">Start listing your car</button></form>
          : <p>Use a seller or dealer account to list a car. <Link href="/register" className="font-semibold text-brand-dark underline">Register one</Link></p>}
      </div>
      <p className="mt-4 text-center text-sm"><Link href="/sell-car-guide" className="text-brand-dark underline">Read the sell-car guide</Link></p>
    </div>
  );
}
