// import type { Metadata } from "next";
// import { withSeo } from "@/lib/seo";
// import Link from "next/link";
// import { brandFacets } from "@/modules/vehicles/vehicles.search";
// export const dynamic = "force-dynamic";
// export async function generateMetadata(): Promise<Metadata> { return withSeo("/used-car-brands", { title: "Used Car Brands", description: "Browse used cars by brand on Carix24.", alternates: { canonical: "/used-car-brands" } }); }
// export default async function Brands() {
//   const brands = await brandFacets().catch(() => []);
//   return (
//     <div className="mx-auto max-w-7xl px-4 py-8">
//       <h1 className="mb-6 text-2xl font-bold">Used car brands</h1>
//       {brands.length === 0 ? <p className="text-slate-600">Brands will appear here as cars are published.</p> :
//         <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">{brands.map((b) => (
//           <li key={b.slug}><Link href={`/used-cars/${b.slug}`} className="block rounded-2xl border bg-white p-5 text-center shadow-sm hover:shadow-md"><div className="text-lg font-bold">{b.name}</div><div className="text-sm text-slate-500">{b.count} {b.count === 1 ? "car" : "cars"}</div></Link></li>))}</ul>}
//     </div>
//   );
// }



import type { Metadata } from "next";
import Link from "next/link";
import { CarFront, ArrowRight, LayoutGrid } from "lucide-react";
import { withSeo } from "@/lib/seo";
import { brandFacets } from "@/modules/vehicles/vehicles.search";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return withSeo("/used-car-brands", {
    title: "Used Car Brands",
    description: "Browse used cars by brand on Carix24.",
    alternates: { canonical: "/used-car-brands" },
  });
}

export default async function Brands() {
  const brands = await brandFacets().catch(() => []);
  const totalCars = brands.reduce((sum, b) => sum + b.count, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand">
            <LayoutGrid className="h-5 w-5 stroke-[2]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Used car brands
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              {brands.length > 0
                ? `${brands.length} ${brands.length === 1 ? "brand" : "brands"} · ${totalCars} reviewed ${totalCars === 1 ? "car" : "cars"} available`
                : "Browse reviewed pre-owned cars by manufacturer"}
            </p>
          </div>
        </div>

        <Link
          href="/used-cars"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-dark transition-colors hover:text-brand hover:underline"
        >
          View all cars
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Empty State */}
      {brands.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center shadow-sm">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <CarFront className="h-6 w-6" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            No brands listed yet
          </h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Brands will appear here automatically as reviewed cars are published
            on Carix24.
          </p>
        </div>
      ) : (
        /* Brands Grid */
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {brands.map((b) => (
            <li key={b.slug}>
              <Link
                href={`/used-cars/${b.slug}`}
                className="group flex h-full flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white p-5 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-md"
              >
                {/* Monogram / Initials Badge */}
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-sm font-bold tracking-tight text-slate-700 transition-colors duration-300 group-hover:bg-brand/10 group-hover:text-brand">
                  {b.name.slice(0, 2).toUpperCase()}
                </div>

                <div className="text-base font-semibold tracking-tight text-slate-900 transition-colors group-hover:text-brand-dark">
                  {b.name}
                </div>

                <span className="mt-1.5 inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 transition-colors group-hover:bg-brand/10 group-hover:text-brand-dark">
                  {b.count} {b.count === 1 ? "car" : "cars"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}