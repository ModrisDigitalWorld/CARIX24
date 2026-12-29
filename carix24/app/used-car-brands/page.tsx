import type { Metadata } from "next";
import { withSeo } from "@/lib/seo";
import Link from "next/link";
import { brandFacets } from "@/modules/vehicles/vehicles.search";
export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> { return withSeo("/used-car-brands", { title: "Used Car Brands", description: "Browse used cars by brand on Carix24.", alternates: { canonical: "/used-car-brands" } }); }
export default async function Brands() {
  const brands = await brandFacets().catch(() => []);
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">Used car brands</h1>
      {brands.length === 0 ? <p className="text-slate-600">Brands will appear here as cars are published.</p> :
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">{brands.map((b) => (
          <li key={b.slug}><Link href={`/used-cars/${b.slug}`} className="block rounded-2xl border bg-white p-5 text-center shadow-sm hover:shadow-md"><div className="text-lg font-bold">{b.name}</div><div className="text-sm text-slate-500">{b.count} {b.count === 1 ? "car" : "cars"}</div></Link></li>))}</ul>}
    </div>
  );
}
