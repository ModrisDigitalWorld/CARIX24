import Link from "next/link";
import type { CarCard } from "@/modules/vehicles/vehicles.search";
import { DEFAULT_LOAN, capitalise, emi, formatKm, formatPrice } from "@/lib/format";

const badgeStyle = { certified: "bg-green-50 text-green-800 border-green-200", certified_plus: "bg-emerald-50 text-emerald-900 border-emerald-300", budget: "bg-blue-50 text-blue-800 border-blue-200" } as const;
const badgeText = { certified: "Certified", certified_plus: "Certified+", budget: "Budget" } as const;

export default function VehicleCard({ car }: { car: CarCard }) {
  const title = `${car.year} ${car.brand} ${car.model}`;
  const perMonth = Math.round(emi(car.price, DEFAULT_LOAN.ratePct, DEFAULT_LOAN.months));
  return (
    <article className="overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:shadow-md">
      <Link href={`/cars/${car.slug}`} className="block">
        <div className="flex h-44 items-center justify-center bg-slate-50">
          {car.image ? <img src={car.image} alt={title} loading="lazy" className="h-full w-full object-contain" /> : <span className="text-sm text-slate-400">Photo coming soon</span>}
        </div>
        <div className="p-4">
          <div className="flex items-start justify-between gap-2"><h3 className="font-bold leading-tight">{title}</h3><span className="whitespace-nowrap font-bold">{formatPrice(car.price)}</span></div>
          <div className="flex items-center justify-between text-sm text-slate-500"><span>{car.variant}</span>{car.price > 0 && <span>EMI ₹{perMonth.toLocaleString("en-IN")}/m*</span>}</div>
          <ul className="mt-3 flex flex-wrap gap-1.5 text-xs">
            {[formatKm(car.km), capitalise(car.fuel), capitalise(car.transmission), car.rto].filter(Boolean).map((t) => <li key={t} className="rounded-md border bg-slate-50 px-2 py-0.5">{t}</li>)}
          </ul>
          <div className="mt-3 flex items-center justify-between text-xs text-slate-500"><span className="truncate">{car.hub ? `${car.hub} · ` : ""}{car.city}</span>
            {car.badge && <span className={`rounded-full border px-2 py-0.5 font-semibold ${badgeStyle[car.badge]}`}>{badgeText[car.badge]}</span>}</div>
        </div>
        {car.highlight && <div className="border-t bg-slate-50 px-4 py-2 text-xs text-slate-600">🛡 {car.highlight}</div>}
      </Link>
    </article>
  );
}
