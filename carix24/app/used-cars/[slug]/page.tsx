import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { withSeo } from "@/lib/seo";
import ListingView from "@/components/ListingView";
import { CITIES } from "@/config/site";
import { parseFilters, type Raw } from "@/modules/vehicles/vehicles.filters";
import { brandFacets } from "@/modules/vehicles/vehicles.search";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ slug: string }>; searchParams: Promise<Raw> };

/** /used-cars/[slug] is either a city (fixed list) or a brand (from the catalog). */
async function resolve(slug: string) {
  const city = CITIES.find((c) => c.slug === slug);
  if (city) return { kind: "city" as const, name: city.name };
  const brand = (await brandFacets().catch(() => [])).find((b) => b.slug === slug);
  return brand ? { kind: "brand" as const, name: brand.name } : null;
}
export async function generateMetadata({ params }: Ctx): Promise<Metadata> {
  const { slug } = await params; const r = await resolve(slug);
  if (!r) return { robots: { index: false } };
  const title = r.kind === "city" ? `Used Cars in ${r.name}` : `Used ${r.name} Cars`;
  return withSeo(`/used-cars/${slug}`, { title, description: `Verified ${title.toLowerCase()} on Carix24. Compare prices, book a test drive and let our team handle the deal.`, alternates: { canonical: `/used-cars/${slug}` } });
}
export default async function Page({ params, searchParams }: Ctx) {
  const { slug } = await params; const r = await resolve(slug); if (!r) notFound();
  const f = parseFilters(await searchParams);
  if (r.kind === "city") f.city = r.name; else f.brands = [slug];
  return <ListingView f={f} base={`/used-cars/${slug}`} heading={r.kind === "city" ? `used cars in ${r.name}` : `used ${r.name} cars`}
    crumbs={[{ href: "/", label: "Home" }, { href: "/buy-cars", label: "Used cars" }, { label: r.kind === "city" ? `Used cars in ${r.name}` : `Used ${r.name}` }]} />;
}
