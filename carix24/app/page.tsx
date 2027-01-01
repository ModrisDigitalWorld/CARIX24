import type { Metadata } from "next";
import Link from "next/link";
import { withSeo } from "@/lib/seo";
import VehicleCard from "@/components/VehicleCard";
import {
  BODY_TYPES,
  FUELS,
  PRICE_BUCKETS,
  TRANSMISSIONS,
  qs,
} from "@/config/site";
import { capitalise } from "@/lib/format";
import { parseFilters } from "@/modules/vehicles/vehicles.filters";
import {
  brandFacets,
  searchVehicles,
} from "@/modules/vehicles/vehicles.search";
import { PAGES } from "@/config/pages";
import HeroSection from "@/components/HeroSection";
import LocationMenu from "@/components/LocationMenu";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  return withSeo("/", {});
}
const safe = async <T,>(p: Promise<T>, fallback: T): Promise<T> => {
  try {
    return await p;
  } catch (e) {
    console.error("home query failed", e);
    return fallback;
  }
};
const Section = ({
  title,
  children,
  href,
}: {
  title: string;
  children: React.ReactNode;
  href?: string;
}) => (
  <section className="mx-auto max-w-7xl px-4 py-8">
    <div className="mb-4 flex items-end justify-between">
      <h2 className="text-2xl font-bold">{title}</h2>
      {href && (
        <Link href={href} className="text-sm font-semibold text-brand-dark">
          View all →
        </Link>
      )}
    </div>
    {children}
  </section>
);
const Chip = ({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) => (
  <Link
    href={href}
    className="rounded-full border bg-white px-4 py-2 text-sm font-medium shadow-sm hover:border-brand"
  >
    {children}
  </Link>
);

export default async function Home() {
  const empty: Awaited<ReturnType<typeof searchVehicles>> = {
    rows: [],
    total: 0,
    pages: 1,
  };
  const [brands, featured, recent, popular] = await Promise.all([
    safe(brandFacets(), []),
    safe(searchVehicles({ ...parseFilters({}), sort: "relevance" }, 4), empty),
    safe(searchVehicles({ ...parseFilters({}), sort: "newest" }, 4), empty),
    safe(searchVehicles({ ...parseFilters({}), sort: "popular" }, 4), empty),
  ]);
  return (
    <>
      {/* <section className="bg-gradient-to-b from-white to-slate-100">
        <div className="mx-auto max-w-7xl px-4 py-14 text-center">
          <h1 className="text-4xl font-bold">
            Buy and sell certified used cars with confidence
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-slate-600">
            Every listing is reviewed. Every deal is coordinated by our team. No
            contact details shared.
          </p>
          <form
            action="/buy-cars"
            role="search"
            className="mx-auto mt-6 flex max-w-xl gap-2"
          >
            <input
              name="q"
              type="search"
              placeholder="Search by brand or model"
              aria-label="Search cars"
              className="flex-1 rounded-full border bg-white px-5 py-3"
            />
            <button className="rounded-full bg-brand px-6 py-3 font-semibold text-white hover:bg-brand-dark">
              Search
            </button>
          </form>
          <div className="mt-5 flex justify-center gap-2">
            <Chip href="/buy-cars">Buy car</Chip>
            <Chip href={`/buy-cars${qs({ fuel: "electric" })}`}>
              Explore EVs
            </Chip>
            <Chip href="/sell-car">Sell car</Chip>
          </div>
        </div>
      </section> */}
      <HeroSection />
      <Section title="Search by budget">
        <div className="flex flex-wrap gap-2">
          {PRICE_BUCKETS.map((b) => (
            <Chip
              key={b.label}
              href={`/buy-cars${qs({ priceMin: b.min, priceMax: b.max })}`}
            >
              {b.label}
            </Chip>
          ))}
        </div>
      </Section>
      <Section title="Explore popular brands" href="/used-car-brands">
        {brands.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {brands.slice(0, 12).map((b) => (
              <li key={b.slug}>
                <Link
                  href={`/used-cars/${b.slug}`}
                  className="block rounded-2xl border bg-white p-4 text-center shadow-sm hover:shadow-md"
                >
                  <b>{b.name}</b>
                  <div className="text-sm text-slate-500">
                    {b.count} {b.count === 1 ? "car" : "cars"}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-slate-500">Brands appear as cars are published.</p>
        )}
      </Section>
      {[
        ["Featured Carix24 cars", featured, "/buy-cars"],
        ["Popular used cars", popular, "/buy-cars?sort=popular"],
        ["Recently listed cars", recent, "/buy-cars?sort=newest"],
      ].map(([t, d, h]) => {
        const rows = (d as typeof empty).rows;
        return rows.length ? (
          <Section key={t as string} title={t as string} href={h as string}>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {rows.map((c) => (
                <VehicleCard key={c.id} car={c} />
              ))}
            </div>
          </Section>
        ) : null;
      })}
      <Section title="Browse by body type">
        <div className="flex flex-wrap gap-2">
          {BODY_TYPES.map((b) => (
            <Chip key={b} href={`/buy-cars${qs({ body: b })}`}>
              {b === "suv" || b === "muv" ? b.toUpperCase() : capitalise(b)}
            </Chip>
          ))}
        </div>
      </Section>
      <Section title="Browse by fuel type">
        <div className="flex flex-wrap gap-2">
          {FUELS.map((f) => (
            <Chip key={f} href={`/buy-cars${qs({ fuel: f })}`}>
              {capitalise(f)}
            </Chip>
          ))}
        </div>
      </Section>
      <Section title="Browse by transmission">
        <div className="flex flex-wrap gap-2">
          {TRANSMISSIONS.map((t) => (
            <Chip key={t} href={`/buy-cars${qs({ transmission: t })}`}>
              {capitalise(t)}
            </Chip>
          ))}
        </div>
      </Section>
      <Section title="Why choose Carix24?">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            [
              "Reviewed listings",
              "Our team checks details, documents and photos before any car goes live.",
            ],
            [
              "Managed deals",
              "We coordinate test drives and purchases for both sides.",
            ],
            [
              "Privacy first",
              "Your phone number and address are never shared with the other party.",
            ],
          ].map(([h, p]) => (
            <div key={h} className="rounded-2xl border bg-white p-5">
              <h3 className="font-bold">{h}</h3>
              <p className="mt-1 text-sm text-slate-600">{p}</p>
            </div>
          ))}
        </div>
      </Section>
      <Section title="How Carix24 works">
        <ol className="grid gap-4 md:grid-cols-4">
          {[
            "Search and shortlist",
            "Book a test drive",
            "Submit a purchase request",
            "We coordinate the deal",
          ].map((s, i) => (
            <li key={s} className="rounded-2xl border bg-white p-5">
              <span className="text-2xl font-bold text-brand">{i + 1}</span>
              <p className="mt-1 font-medium">{s}</p>
            </li>
          ))}
        </ol>
      </Section>
      <section className="mx-auto my-8 max-w-7xl px-4">
        <div className="rounded-3xl bg-slate-900 p-8 text-center text-white">
          <h2 className="text-2xl font-bold">Want to sell your car?</h2>
          <p className="mt-1 text-slate-300">
            List it for free. We review it, find buyers and handle the deal.
          </p>
          <Link
            href="/sell-car"
            className="mt-4 inline-block rounded-lg bg-brand px-6 py-2.5 font-semibold"
          >
            Sell your car
          </Link>
        </div>
      </section>
      <Section title="Frequently asked questions">
        <div className="space-y-2">
          {PAGES.faq.sections.map((s) => (
            <details key={s.h} className="rounded-xl border bg-white p-4">
              <summary className="font-semibold">{s.h}</summary>
              <p className="mt-2 text-sm text-slate-600">{s.p}</p>
            </details>
          ))}
        </div>
      </Section>
      <Section title="Used cars in India, made simple">
        <p className="max-w-4xl leading-relaxed text-slate-600">
          Carix24 helps you buy and sell pre-owned cars in Delhi NCR, Karnal,
          Chandigarh, Uttar Pradesh and Punjab. Filter by budget, brand, fuel
          type, transmission, kilometres driven and ownership, then let our team
          handle the test drive and the purchase.
        </p>
      </Section>
    </>
  );
}
