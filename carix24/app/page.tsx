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

import {
  ShieldCheck,
  Handshake,
  Lock,
  Search,
  CalendarCheck,
  FileText,
  ArrowRight,
  ChevronDown,
  MapPin,
  Sparkles,
} from "lucide-react";

const benefits = [
  {
    icon: ShieldCheck,
    title: "Reviewed listings",
    description:
      "Our team checks details, documents, and photos before any car goes live.",
    iconColor: "text-emerald-600 bg-emerald-50",
  },
  {
    icon: Handshake,
    title: "Managed deals",
    description:
      "We coordinate test drives and purchases smoothly for both sides.",
    iconColor: "text-blue-600 bg-blue-50",
  },
  {
    icon: Lock,
    title: "Privacy first",
    description:
      "Your phone number and address are never shared with the other party.",
    iconColor: "text-amber-600 bg-amber-50",
  },
];

const steps = [
  {
    icon: Search,
    title: "Search and shortlist",
    description: "Browse reviewed cars and save the ones that fit your budget.",
  },
  {
    icon: CalendarCheck,
    title: "Book a test drive",
    description: "Pick a convenient time—we handle the coordination for you.",
  },
  {
    icon: FileText,
    title: "Submit a purchase request",
    description:
      "Send your offer securely without sharing personal contact info.",
  },
  {
    icon: Handshake,
    title: "We coordinate the deal",
    description: "Our team guides both sides through paperwork and handover.",
  },
];

const regions = [
  "Delhi NCR",
  "Karnal",
  "Chandigarh",
  "Uttar Pradesh",
  "Punjab",
];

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
      <Section title="Search By Budget">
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
      <Section title="Explore Popular Brands" href="/used-car-brands">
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
        ["Featured Carix24 Cars", featured, "/buy-cars"],
        ["Popular Used Cars", popular, "/buy-cars?sort=popular"],
        ["Recently Listed Cars", recent, "/buy-cars?sort=newest"],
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
      <Section title="Browse By Body Type">
        <div className="flex flex-wrap gap-2">
          {BODY_TYPES.map((b) => (
            <Chip key={b} href={`/buy-cars${qs({ body: b })}`}>
              {b === "suv" || b === "muv" ? b.toUpperCase() : capitalise(b)}
            </Chip>
          ))}
        </div>
      </Section>
      <Section title="Browse By Fuel Type">
        <div className="flex flex-wrap gap-2">
          {FUELS.map((f) => (
            <Chip key={f} href={`/buy-cars${qs({ fuel: f })}`}>
              {capitalise(f)}
            </Chip>
          ))}
        </div>
      </Section>
      <Section title="Browse By Transmission">
        <div className="flex flex-wrap gap-2">
          {TRANSMISSIONS.map((t) => (
            <Chip key={t} href={`/buy-cars${qs({ transmission: t })}`}>
              {capitalise(t)}
            </Chip>
          ))}
        </div>
      </Section>
      {/* <Section title="Why choose Carix24?">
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
      </Section> */}
      <Section title="Why Choose Carix24?">
        <div className="grid gap-6 md:grid-cols-3">
          {benefits.map(({ icon: Icon, title, description, iconColor }) => (
            <div
              key={title}
              className="group relative flex flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-md"
            >
              <div
                className={`mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105 ${iconColor}`}
              >
                <Icon className="h-6 w-6 stroke-[2]" />
              </div>

              <h3 className="text-lg font-semibold tracking-tight text-slate-900">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {description}
              </p>
            </div>
          ))}
        </div>
      </Section>
      {/* <Section title="How Carix24 works">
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
      </Section> */}

      <Section title="How Carix24 works">
        <ol className="relative grid gap-6 md:grid-cols-4">
          {steps.map(({ icon: Icon, title, description }, i) => (
            <li
              key={title}
              className="group relative flex flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-md"
            >
              {/* Step number + icon header */}
              <div className="mb-5 flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand transition-transform duration-300 group-hover:scale-105">
                  <Icon className="h-5 w-5 stroke-[2]" />
                </div>
                <span className="text-sm font-bold tracking-wider text-slate-300 transition-colors group-hover:text-brand">
                  0{i + 1}
                </span>
              </div>

              {/* Content */}
              <h3 className="text-base font-semibold tracking-tight text-slate-900">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {description}
              </p>

              {/* Connector arrow on desktop (hidden on last item) */}
              {i < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-4 top-1/2 hidden h-px w-2 bg-slate-300 md:block"
                />
              )}
            </li>
          ))}
        </ol>
      </Section>
      {/* <section className="mx-auto my-8 max-w-7xl px-4">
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
      </Section> */}
      {/* Sell Your Car CTA Banner */}
      <section className="mx-auto my-12 max-w-7xl px-4">
        <div className="relative overflow-hidden rounded-3xl bg-slate-900 px-6 py-12 text-center text-white shadow-lg sm:px-12 sm:py-16">
          {/* Subtle decorative glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-brand/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-brand/10 blur-3xl"
          />

          <div className="relative mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-slate-200 backdrop-blur-sm">
              {/* <Sparkles className="h-3.5 w-3.5 text-brand" /> */}
              Free listing · Zero hassle
            </span>

            <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Want to sell your car?
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-300">
              List it for free. We review every car, bring verified buyers, and
              handle the entire deal while keeping your contact details private.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/sell-car"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-7 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark hover:shadow-md sm:w-auto"
              >
                Sell your car
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/sell-car-guide"
                className="inline-flex w-full items-center justify-center rounded-xl border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 sm:w-auto"
              >
                Read sell-car guide
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      {/* <Section title="Frequently asked questions">
  <div className="mx-auto max-w-4xl space-y-3">
    {PAGES.faq.sections.map((s) => (
      <details
        key={s.h}
        className="group rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-200 hover:border-slate-300 open:border-brand/40 open:shadow-md"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-left text-base font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
          <span>{s.h}</span>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-all duration-200 group-open:rotate-180 group-open:bg-brand/10 group-open:text-brand">
            <ChevronDown className="h-4 w-4" />
          </span>
        </summary>
        <div className="border-t border-slate-100 px-5 pb-5 pt-3">
          <p className="text-sm leading-relaxed text-slate-600">{s.p}</p>
        </div>
      </details>
    ))}
  </div>
          </Section> */}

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
      {/* SEO / Service Area Section */}
      <Section title="Used cars in India, made simple">
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6 sm:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-3xl">
              <p className="text-base leading-relaxed text-slate-600">
                Carix24 helps you buy and sell pre-owned cars with confidence.
                Filter by budget, brand, fuel type, transmission, kilometres
                driven, and ownership—then let our team handle the test drive
                and the purchase.
              </p>
              
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {regions.map((city) => (
                  <span
                    key={city}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm"
                  >
                    <MapPin className="h-3 w-3 text-brand" />
                    {city}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div className="text-xs">
                <div className="font-semibold text-slate-900">
                  100% Reviewed
                </div>
                <div className="text-slate-500">Private & managed</div>
              </div>
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}
