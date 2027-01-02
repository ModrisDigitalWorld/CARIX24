import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CarActions from "@/components/CarActions";
import EmiCalculator from "@/components/EmiCalculator";
import ImageGallery from "@/components/ImageGallery";
import InspectionReport from "@/components/InspectionReport";
import Spin360 from "@/components/Spin360";
import { withSeo } from "@/lib/seo";
import VehicleCard from "@/components/VehicleCard";
import { SITE } from "@/config/site";
import {
  DEFAULT_LOAN,
  capitalise,
  emi,
  formatKm,
  formatPrice,
} from "@/lib/format";
import { breadcrumbJsonLd, safeJson, vehicleJsonLd } from "@/lib/jsonld";
import { readSession } from "@/lib/session";
import { isFavorite } from "@/modules/favorites/favorites.service";
import { getPublishedVehicle } from "@/modules/vehicles/vehicles.details";
import { parseFilters } from "@/modules/vehicles/vehicles.filters";
import { searchVehicles } from "@/modules/vehicles/vehicles.search";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ slug: string }> };
const titleOf = (v: {
  year: number;
  brand: string;
  model: string;
  variant: string;
}) => `${v.year} ${v.brand} ${v.model} ${v.variant}`;

export async function generateMetadata({ params }: Ctx): Promise<Metadata> {
  const v = await getPublishedVehicle((await params).slug, false);
  if (!v) return { title: "Car not found", robots: { index: false } };
  const t = `${titleOf(v)} – ${formatKm(v.km)}, ${capitalise(v.fuel)}`;
  const d = `Used ${titleOf(v)}, ${formatKm(v.km)}, ${capitalise(v.fuel)}, ${capitalise(v.transmission)} in ${v.city} for ${formatPrice(v.price)}. Book a test drive on Carix24.`;
  return withSeo(`/cars/${v.slug}`, {
    title: t,
    description: d,
    alternates: { canonical: `/cars/${v.slug}` },
    openGraph: {
      title: t,
      description: d,
      type: "website",
      images: v.images[0] ? [v.images[0].url] : undefined,
    },
    twitter: { card: "summary_large_image", title: t, description: d },
  });
}

export default async function CarPage({ params }: Ctx) {
  const slug = (await params).slug;
  const [v, session] = await Promise.all([
    getPublishedVehicle(slug),
    readSession(),
  ]);
  if (!v) notFound();
  const [saved, similar] = await Promise.all([
    session ? isFavorite(session.sub, v.id).catch(() => false) : false,
    v.price > 0
      ? searchVehicles(
          {
            ...parseFilters({}),
            brands: [v.brandSlug],
            priceMin: Math.round(v.price * 0.75),
            priceMax: Math.round(v.price * 1.25),
          },
          5,
        )
          .then((r) => r.rows.filter((c) => c.id !== v.id).slice(0, 4))
          .catch(() => [])
      : [],
  ]);
  const title = titleOf(v),
    url = `${SITE.url}/cars/${v.slug}`;
  const minDate = new Date(Date.now() + 86400_000).toISOString().slice(0, 10);
  const specs: [string, string | number | null][] = [
    ["Brand", v.brand],
    ["Model", v.model],
    ["Variant", v.variant],
    ["Manufacturing year", v.year],
    ["Registration year", v.registrationYear],
    ["Kilometres driven", `${v.km.toLocaleString("en-IN")}K km`],
    ["Fuel", capitalise(v.fuel)],
    ["Transmission", capitalise(v.transmission)],
    [
      "Body type",
      v.bodyType.toUpperCase() === "SUV" || v.bodyType === "muv"
        ? v.bodyType.toUpperCase()
        : capitalise(v.bodyType),
    ],
    ["Ownership", v.owners === 1 ? "1st owner" : `${v.owners} owners`],
    ["Colour", v.colour ? capitalise(v.colour) : null],
    ["Engine", v.engineCc ? `${v.engineCc} cc` : null],
    ["Seats", v.seats],
    ["Registration (RTO)", v.rto],
    [
      "Insurance",
      v.insuranceType
        ? `${capitalise(v.insuranceType)}${v.insuranceValidUntil ? `, valid till ${v.insuranceValidUntil.toLocaleDateString("en-IN")}` : ""}`
        : null,
    ],
    ["Location", v.hub ? `${v.hub}, ${v.city}` : v.city],
    ["Seller type", capitalise(v.seller)],
  ];
  const top = v.features.filter((f) => f.isTop),
    groups = [...new Set(v.features.map((f) => f.category))];
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJson(
            vehicleJsonLd({
              name: title,
              url,
              image: v.images[0]?.url,
              brand: v.brand,
              model: v.model,
              year: v.year,
              km: v.km ? `${v.km}k km` : undefined,
              fuel: v.fuel,
              transmission: v.transmission,
              colour: v.colour,
              price: v.price,
              description: v.description,
            }),
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJson(
            breadcrumbJsonLd([
              { name: "Home", url: SITE.url },
              { name: "Used cars", url: `${SITE.url}/buy-cars` },
              { name: v.brand, url: `${SITE.url}/used-cars/${v.brandSlug}` },
              { name: title, url },
            ]),
          ),
        }}
      />
      <nav
        aria-label="Breadcrumb"
        className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500"
      >
        <Link href="/" className="hover:underline">
          Home
        </Link>{" "}
        ›{" "}
        <Link href="/buy-cars" className="hover:underline">
          Used cars
        </Link>{" "}
        ›{" "}
        <Link href={`/used-cars/${v.brandSlug}`} className="hover:underline">
          {v.brand}
        </Link>{" "}
        › <span className="text-ink">{title}</span>
      </nav>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <ImageGallery images={v.images} title={title} />
          {v.spin.length >= 4 && <Spin360 frames={v.spin} title={title} />}
          {v.inspection && <InspectionReport inspection={v.inspection} />}
          {top.length > 0 && (
            <section>
              <h2 className="mb-2 text-lg font-bold">Top features</h2>
              <ul className="flex flex-wrap gap-2">
                {top.map((f) => (
                  <li
                    key={f.name}
                    className="rounded-full border bg-white px-3 py-1 text-sm"
                  >
                    {f.name}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <h2 className="mb-2 text-lg font-bold">Specifications</h2>
            <dl className="grid gap-px overflow-hidden rounded-2xl border bg-slate-200 sm:grid-cols-2">
              {specs
                .filter(([, val]) => val !== null && val !== "")
                .map(([k, val]) => (
                  <div
                    key={k}
                    className="flex justify-between bg-white px-4 py-2.5 text-sm"
                  >
                    <dt className="text-slate-500">{k}</dt>
                    <dd className="font-medium">{val}</dd>
                  </div>
                ))}
            </dl>
          </section>
          {v.description && (
            <section>
              <h2 className="mb-2 text-lg font-bold">About this car</h2>
              <p className="whitespace-pre-line leading-relaxed text-slate-700">
                {v.description}
              </p>
            </section>
          )}
          {groups.length > 0 && (
            <section>
              <h2 className="mb-2 text-lg font-bold">Features</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {groups.map((g) => (
                  <div key={g} className="rounded-2xl border bg-white p-4">
                    {(groups.length > 1 || g !== "features") && (
                      <h3 className="mb-1 font-semibold">{capitalise(g)}</h3>
                    )}
                    <ul className="list-inside list-disc text-sm text-slate-700">
                      {v.features
                        .filter((f) => f.category === g)
                        .map((f) => (
                          <li key={f.name}>{f.name}</li>
                        ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}
          <section className="rounded-2xl border bg-white p-5">
            <h2 className="mb-2 text-lg font-bold">Carix24 benefits</h2>
            <ul className="list-inside list-disc space-y-1 text-sm text-slate-700">
              <li>Listing reviewed by our team before it was published</li>
              <li>Test drives and purchase coordinated by Carix24 staff</li>
              <li>Your contact details are never shared with the seller</li>
            </ul>
          </section>
          {v.price > 0 && <EmiCalculator price={v.price} />}
        </div>
        <aside className="space-y-4 lg:sticky lg:top-32 lg:self-start">
          <div className="rounded-2xl border bg-white p-5">
            <h1 className="text-xl font-bold leading-tight">{title}</h1>
            {v.badge && (
              <span
                data-testid="car-badge"
                className="mt-1 inline-block rounded-full border border-green-300 bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-800"
              >
                {
                  (
                    {
                      certified: "Certified",
                      certified_plus: "Certified+",
                      budget: "Budget",
                    } as const
                  )[v.badge]
                }
              </span>
            )}
            {/* <p className="mt-1 text-sm text-slate-500">{formatKm(v.km)} · {capitalise(v.fuel)} · {capitalise(v.transmission)} · {v.owners === 1 ? "1st owner" : `${v.owners} owners`}</p>
             */}
            <p className="mt-1 text-sm text-slate-500">
              {v.km}K km · {capitalise(v.fuel)} · {capitalise(v.transmission)} ·{" "}
              {v.owners === 1 ? "1st owner" : `${v.owners} owners`}
            </p>
            <p className="mt-3 text-3xl font-bold">{formatPrice(v.price)}</p>
            {v.price > 0 && (
              <p className="text-sm text-slate-500">
                EMI from ₹
                {Math.round(
                  emi(v.price, DEFAULT_LOAN.ratePct, DEFAULT_LOAN.months),
                ).toLocaleString("en-IN")}
                /month*
              </p>
            )}
            {v.highlight && (
              <p className="mt-3 rounded-lg bg-slate-50 p-2 text-sm">
                🛡 {v.highlight}
              </p>
            )}
            <p className="mt-3 text-sm text-slate-600">
              📍 {v.hub ? `${v.hub}, ` : ""}
              {v.city}
            </p>
          </div>
          <CarActions
            vehicleId={v.id}
            loggedIn={!!session}
            saved={saved}
            nextPath={`/cars/${v.slug}`}
            minDate={minDate}
          />
        </aside>
      </div>
      {similar.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-xl font-bold">Similar cars</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((c) => (
              <VehicleCard key={c.id} car={c} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
