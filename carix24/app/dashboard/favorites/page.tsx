import type { Metadata } from "next";
import Link from "next/link";
import VehicleCard from "@/components/VehicleCard";
import { requireUser } from "@/lib/session";
import { favoriteIds } from "@/modules/favorites/favorites.service";
import { carsByIds } from "@/modules/vehicles/vehicles.search";
export const metadata: Metadata = { title: "My favorites", robots: { index: false } };
export const dynamic = "force-dynamic";
export default async function Favorites() {
  const { user } = await requireUser(); const cars = await carsByIds(await favoriteIds(user.id));
  return (<div className="mx-auto max-w-5xl px-4 py-8"><h1 className="mb-4 text-2xl font-bold">My favorites</h1>
    {cars.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{cars.map((c) => <VehicleCard key={c.id} car={c} />)}</div> : <p className="rounded-2xl border bg-white p-8 text-center text-slate-600">No saved cars yet. <Link href="/buy-cars" className="font-semibold text-brand-dark underline">Browse used cars</Link></p>}</div>);
}
