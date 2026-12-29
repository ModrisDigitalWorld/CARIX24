/** 508000 -> "₹ 5.08 Lakh"; 12500000 -> "₹ 1.25 Cr" */
export function formatPrice(rupees: number): string {
  if (!Number.isFinite(rupees) || rupees <= 0) return "Price on request";
  if (rupees >= 10_000_000) return `₹ ${trim(rupees / 10_000_000)} Cr`;
  if (rupees >= 100_000) return `₹ ${trim(rupees / 100_000)} Lakh`;
  return `₹ ${rupees.toLocaleString("en-IN")}`;
}
const trim = (n: number) => n.toFixed(2).replace(/\.?0+$/, "");
/** 24500 -> "24.5K km"; 950 -> "950 km" */
export function formatKm(km: number): string { return km >= 1000 ? `${trim(km / 1000).replace(/(\.\d)0$/, "$1")}K km` : `${km} km`; }
/** Standard reducing-balance EMI. Rate is annual percent. */
export function emi(principal: number, annualRatePct: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  const r = annualRatePct / 12 / 100;
  if (r === 0) return principal / months;
  const f = Math.pow(1 + r, months);
  return (principal * r * f) / (f - 1);
}
export const DEFAULT_LOAN = { ratePct: 10.99, months: 60 }; // configurable; 10.99% mirrors the "ROI from 10.99%" banner in the reference
export const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
