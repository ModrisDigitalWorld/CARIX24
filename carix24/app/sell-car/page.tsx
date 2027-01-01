// import type { Metadata } from "next";
// import { withSeo } from "@/lib/seo";
// import Link from "next/link";
// import { createDraftAction } from "@/app/actions/sell";
// import { readSession } from "@/lib/session";
// export async function generateMetadata(): Promise<Metadata> { return withSeo("/sell-car", { title: "Sell Your Car Online", description: "List your used car on Carix24. We review it, find buyers and coordinate the deal. Your contact details stay private.", alternates: { canonical: "/sell-car" } }); }
// export const dynamic = "force-dynamic";
// const steps = [["Tell us about your car", "Brand, model, year, kilometres, ownership and price."], ["Add photos and documents", "Front, rear, sides, interior, dashboard and your RC."], ["We review it", "Our team checks details, documents and photos before it goes live."], ["We handle buyers", "Test drives and offers are coordinated by us; your number stays private."]];
// export default async function SellCar({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
//   const [s, sp] = await Promise.all([readSession(), searchParams]); const canSell = s?.role === "seller" || s?.role === "dealer";
//   return (
//     <div className="mx-auto max-w-4xl px-4 py-10">
//       <h1 className="text-3xl font-bold">Sell your car with Carix24</h1><p className="mt-2 text-slate-600">List for free. We review every car, bring buyers and coordinate the deal.</p>
//       <ol className="mt-6 grid gap-4 sm:grid-cols-2">{steps.map(([h, p], i) => <li key={h} className="rounded-2xl border bg-white p-5"><span className="text-2xl font-bold text-brand">{i + 1}</span><h2 className="font-bold">{h}</h2><p className="text-sm text-slate-600">{p}</p></li>)}</ol>
//       <div className="mt-8 rounded-2xl border bg-white p-6 text-center">
//         {sp.notice === "role" && <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Your account is a buyer account. Create a seller or dealer account to list cars.</p>}
//         {!s ? <><p className="mb-3">Create a seller or dealer account to get started.</p><Link href="/register" className="rounded-lg bg-brand px-6 py-2.5 font-semibold text-white">Create account</Link> <Link href="/login?next=/sell-car" className="ml-2 font-semibold text-brand-dark underline">Log in</Link></>
//           : canSell ? <form action={createDraftAction}><button className="rounded-lg bg-brand px-8 py-3 font-semibold text-white hover:bg-brand-dark">Start listing your car</button></form>
//           : <p>Use a seller or dealer account to list a car. <Link href="/register" className="font-semibold text-brand-dark underline">Register one</Link></p>}
//       </div>
//       <p className="mt-4 text-center text-sm"><Link href="/sell-car-guide" className="text-brand-dark underline">Read the sell-car guide</Link></p>
//     </div>
//   );
// }



import type { Metadata } from "next";
import Link from "next/link";
import {
  Car,
  Camera,
  ShieldCheck,
  Handshake,
  ArrowRight,
  BookOpen,
  AlertCircle,
  Lock,
} from "lucide-react";
import { withSeo } from "@/lib/seo";
import { createDraftAction } from "@/app/actions/sell";
import { readSession } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  return withSeo("/sell-car", {
    title: "Sell Your Car Online",
    description:
      "List your used car on Carix24. We review it, find buyers and coordinate the deal. Your contact details stay private.",
    alternates: { canonical: "/sell-car" },
  });
}

export const dynamic = "force-dynamic";

const steps = [
  {
    icon: Car,
    title: "Tell us about your car",
    description: "Brand, model, year, kilometres, ownership and price.",
  },
  {
    icon: Camera,
    title: "Add photos and documents",
    description: "Front, rear, sides, interior, dashboard and your RC.",
  },
  {
    icon: ShieldCheck,
    title: "We review it",
    description:
      "Our team checks details, documents and photos before it goes live.",
  },
  {
    icon: Handshake,
    title: "We handle buyers",
    description:
      "Test drives and offers are coordinated by us; your number stays private.",
  },
];

export default async function SellCar({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const [s, sp] = await Promise.all([readSession(), searchParams]);
  const canSell = s?.role === "seller" || s?.role === "dealer";

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      {/* Header */}
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
          <Lock className="h-3.5 w-3.5" />
          100% Privacy Protected
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Sell your car with Carix24
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-slate-600">
          List for free. We review every car, bring verified buyers, and
          coordinate the deal from start to finish.
        </p>
      </div>

      {/* Steps Grid */}
      <ol className="mt-10 grid gap-5 sm:grid-cols-2">
        {steps.map(({ icon: Icon, title, description }, i) => (
          <li
            key={title}
            className="group flex flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-md"
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand transition-transform duration-300 group-hover:scale-105">
                <Icon className="h-5 w-5 stroke-[2]" />
              </div>
              <span className="text-sm font-bold tracking-wider text-slate-300 transition-colors group-hover:text-brand">
                0{i + 1}
              </span>
            </div>
            <h2 className="text-base font-semibold tracking-tight text-slate-900">
              {title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {description}
            </p>
          </li>
        ))}
      </ol>

      {/* CTA Card */}
      <div className="mt-10 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-8 text-center shadow-sm">
        {sp.notice === "role" && (
          <div className="mx-auto mb-5 flex max-w-md items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-left text-sm text-amber-800">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Your account is a buyer account. Create a seller or dealer account
              to list cars.
            </span>
          </div>
        )}

        {!s ? (
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Ready to list your car?
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Create a free seller or dealer account to get started.
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-dark sm:w-auto"
              >
                Create account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login?next=/sell-car"
                className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 sm:w-auto"
              >
                Log in
              </Link>
            </div>
          </div>
        ) : canSell ? (
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Your seller account is ready
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Takes about 3 minutes to submit your car details and photos.
            </p>
            <form action={createDraftAction} className="mt-6">
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-8 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-dark"
              >
                Start listing your car
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        ) : (
          <div>
            <p className="text-sm text-slate-700">
              Please use a seller or dealer account to list a car.
            </p>
            <Link
              href="/register"
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
            >
              Register a seller account
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>

      {/* Guide Link */}
      <div className="mt-6 text-center">
        <Link
          href="/sell-car-guide"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-dark transition-colors hover:text-brand hover:underline"
        >
          <BookOpen className="h-4 w-4" />
          Read the sell-car guide
        </Link>
      </div>
    </div>
  );
}