import { BODY_TYPES, COLOURS, FUELS, SELLER_TYPES, SORTS, TRANSMISSIONS } from "@/config/site";
export const PAGE_SIZE = 12;
export type Raw = Record<string, string | string[] | undefined>;
export interface Filters {
  q?: string; brands: string[]; city?: string; priceMin?: number; priceMax?: number; yearMin?: number; kmMax?: number;
  fuel: string[]; body: string[]; transmission: string[]; colours: string[]; ownerMax?: number; seats?: number; hub?: string;
  sellerType?: "individual" | "dealer"; sort: (typeof SORTS)[number]; page: number;
}
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const list = (v: string | string[] | undefined, allowed?: readonly string[]) => {
  const items = (Array.isArray(v) ? v.join(",") : v ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return [...new Set(allowed ? items.filter((i) => allowed.includes(i)) : items.filter((i) => /^[a-z0-9-]{1,40}$/.test(i)))].slice(0, 20);
};
const num = (v: string | string[] | undefined, min: number, max: number) => {
  const s = one(v); if (s === undefined || s.trim() === "") return undefined;
  const n = Number(s); return Number.isInteger(n) && n >= min && n <= max ? n : undefined;
};
/** Never throws: invalid values are ignored so a hand-edited URL cannot break the page. */
export function parseFilters(raw: Raw): Filters {
  const q = one(raw.q)?.trim().slice(0, 80);
  const hub = one(raw.hub); const sort = one(raw.sort) as Filters["sort"]; const st = one(raw.sellerType) as Filters["sellerType"];
  return {
    q: q || undefined, brands: list(raw.brand), city: one(raw.city)?.trim().slice(0, 60) || undefined,
    priceMin: num(raw.priceMin, 0, 1e9), priceMax: num(raw.priceMax, 0, 1e9), yearMin: num(raw.yearMin, 1990, 2100), kmMax: num(raw.kmMax, 0, 1e7),
    fuel: list(raw.fuel, FUELS), body: list(raw.body, BODY_TYPES), transmission: list(raw.transmission, TRANSMISSIONS), colours: list(raw.colour, COLOURS.map((c) => c.name)),
    ownerMax: num(raw.ownerMax, 1, 10), seats: num(raw.seats, 2, 15), hub: hub && /^[0-9a-f-]{36}$/i.test(hub) ? hub : undefined,
    sellerType: st && SELLER_TYPES.includes(st) ? st : undefined, sort: SORTS.includes(sort) ? sort : "relevance", page: num(raw.page, 1, 10000) ?? 1
  };
}
