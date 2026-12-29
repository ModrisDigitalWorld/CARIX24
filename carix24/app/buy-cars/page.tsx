import type { Metadata } from "next";
import { withSeo } from "@/lib/seo";
import ListingView from "@/components/ListingView";
import { parseFilters, type Raw } from "@/modules/vehicles/vehicles.filters";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> { return withSeo("/buy-cars", { title: "Buy Used Cars", description: "Browse verified used cars by brand, budget, fuel, transmission and more.", alternates: { canonical: "/buy-cars" } }); }

export default async function BuyCars({ searchParams }: { searchParams: Promise<Raw> }) {
  const f = parseFilters(await searchParams);
  return <ListingView f={f} base="/buy-cars" heading="used cars available" crumbs={[{ href: "/", label: "Home" }, { label: "Used cars" }]} />;
}
