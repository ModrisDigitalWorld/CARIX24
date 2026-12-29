import { describe, it, expect } from "vitest";
import { formatPrice, formatKm, emi } from "@/lib/format";
describe("formatPrice", () => {
  it("formats lakh", () => expect(formatPrice(508000)).toBe("₹ 5.08 Lakh"));
  it("trims trailing zeros", () => expect(formatPrice(600000)).toBe("₹ 6 Lakh"));
  it("formats crore", () => expect(formatPrice(12500000)).toBe("₹ 1.25 Cr"));
  it("handles small and invalid", () => { expect(formatPrice(50000)).toBe("₹ 50,000"); expect(formatPrice(0)).toBe("Price on request"); expect(formatPrice(NaN)).toBe("Price on request"); });
});
describe("formatKm", () => { it("works", () => { expect(formatKm(24500)).toBe("24.5K km"); expect(formatKm(30000)).toBe("30K km"); expect(formatKm(950)).toBe("950 km"); }); });
describe("emi", () => {
  it("matches the standard formula", () => expect(Math.round(emi(1_000_000, 12, 12))).toBe(88849));
  it("zero rate divides evenly", () => expect(emi(120000, 0, 12)).toBe(10000));
  it("returns 0 for bad input", () => { expect(emi(0, 10, 12)).toBe(0); expect(emi(1000, 10, 0)).toBe(0); });
  it("longer tenure lowers EMI", () => expect(emi(500000, 10.99, 84)).toBeLessThan(emi(500000, 10.99, 60)));
});
