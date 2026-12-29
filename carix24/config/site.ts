export const SITE = { name: "Carix24", url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000", phone: process.env.NEXT_PUBLIC_SUPPORT_PHONE ?? "" };
export const CITIES = [
  { slug: "delhi-ncr", name: "Delhi NCR" }, { slug: "karnal", name: "Karnal" }, { slug: "chandigarh", name: "Chandigarh" },
  { slug: "uttar-pradesh", name: "Uttar Pradesh" }, { slug: "punjab", name: "Punjab" }
];
export const PRICE_BUCKETS: { label: string; min?: number; max?: number }[] = [
  { label: "Under 3 Lakh", max: 300000 }, { label: "3-4 Lakh", min: 300000, max: 400000 }, { label: "4-5 Lakh", min: 400000, max: 500000 },
  { label: "5-6 Lakh", min: 500000, max: 600000 }, { label: "6-8 Lakh", min: 600000, max: 800000 }, { label: "8-10 Lakh", min: 800000, max: 1000000 }, { label: "Above 10 Lakh", min: 1000000 }
];
export const FUELS = ["petrol", "diesel", "cng", "electric", "hybrid"] as const;
export const BODY_TYPES = ["hatchback", "sedan", "suv", "muv"] as const;
export const TRANSMISSIONS = ["automatic", "manual"] as const;
export const SELLER_TYPES = ["individual", "dealer"] as const;
export const SORTS = ["relevance", "price_asc", "price_desc", "newest", "popular"] as const;
export const YEARS = [2024, 2022, 2020, 2018, 2016, 2014];
export const KMS = [10000, 30000, 50000, 75000, 100000];
export const COLOURS = [
  { name: "white", hex: "#ffffff" }, { name: "black", hex: "#111827" }, { name: "silver", hex: "#cbd5e1" }, { name: "grey", hex: "#94a3b8" },
  { name: "red", hex: "#dc2626" }, { name: "blue", hex: "#2563eb" }, { name: "brown", hex: "#d6c6a5" }, { name: "yellow", hex: "#facc15" }, { name: "green", hex: "#16a34a" }, { name: "orange", hex: "#f97316" }
];
export const qs = (o: Record<string, string | number | undefined>) => {
  const p = new URLSearchParams(); for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== "") p.set(k, String(v)); const s = p.toString(); return s ? `?${s}` : "";
};
