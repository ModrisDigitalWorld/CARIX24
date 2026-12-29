import Link from "next/link";
import FilterSidebar from "./FilterSidebar";
import VehicleCard from "./VehicleCard";
import { brandFacets, hubList, searchVehicles } from "@/modules/vehicles/vehicles.search";
import type { Filters } from "@/modules/vehicles/vehicles.filters";

const pageHref = (base: string, f: Filters, page: number) => {
  const p = new URLSearchParams();
  const add = (k: string, v: unknown) => { if (v !== undefined && v !== "") p.set(k, String(v)); };
  add("q", f.q); add("sort", f.sort !== "relevance" ? f.sort : undefined); add("priceMin", f.priceMin); add("priceMax", f.priceMax); add("yearMin", f.yearMin); add("kmMax", f.kmMax);
  add("ownerMax", f.ownerMax); add("seats", f.seats); add("hub", f.hub); add("sellerType", f.sellerType);
  for (const [k, arr] of [["brand", f.brands], ["fuel", f.fuel], ["body", f.body], ["transmission", f.transmission], ["colour", f.colours]] as const) if (arr.length) p.set(k, arr.join(","));
  if (page > 1) p.set("page", String(page)); const s = p.toString(); return s ? `${base}?${s}` : base;
};

export default async function ListingView({ f, base, heading, crumbs }: { f: Filters; base: string; heading: string; crumbs: { href?: string; label: string }[] }) {
  const [res, brands, hubs] = await Promise.all([searchVehicles(f), brandFacets().catch(() => []), hubList().catch(() => [])]);
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <nav aria-label="Breadcrumb" className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
        {crumbs.map((c, i) => <span key={c.label}>{i > 0 && " › "}{c.href ? <Link href={c.href} className="hover:underline">{c.label}</Link> : <span className="text-ink">{c.label}</span>}</span>)}
      </nav>
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <FilterSidebar f={f} action={base} brands={brands} hubs={hubs} />
        <section>
          {/* <div className="mb-3 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-slate-800 p-4 text-white"><b>Home test drive</b><p className="text-sm text-slate-300">Book a test drive; our team coordinates the slot.</p></div>
            <div className="rounded-2xl bg-amber-100 p-4"><b>Used car loans</b><p className="text-sm">EMI shown on cards is indicative (10.99%, 60 months).</p></div>
            <div className="rounded-2xl bg-green-800 p-4 text-white"><b>Verified listings</b><p className="text-sm text-green-100">Every car is reviewed before it goes live.</p></div>
          </div> */}
          <h1 className="mb-3 text-xl font-bold">{res.total} {heading}</h1>
          {res.rows.length === 0 ? <p className="rounded-2xl border bg-white p-8 text-center text-slate-600">No cars match these filters. Try removing a filter or <a className="font-semibold text-brand-dark underline" href={base}>reset all</a>.</p>
            : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{res.rows.map((c) => <VehicleCard key={c.id} car={c} />)}</div>}
          {res.pages > 1 && (
            <nav aria-label="Pagination" className="mt-6 flex items-center justify-center gap-3 text-sm">
              {f.page > 1 && <Link href={pageHref(base, f, f.page - 1)} rel="prev" className="rounded-lg border bg-white px-4 py-2">← Previous</Link>}
              <span>Page {f.page} of {res.pages}</span>
              {f.page < res.pages && <Link href={pageHref(base, f, f.page + 1)} rel="next" className="rounded-lg border bg-white px-4 py-2">Next →</Link>}
            </nav>)}
        </section>
      </div>
    </div>
  );
}
