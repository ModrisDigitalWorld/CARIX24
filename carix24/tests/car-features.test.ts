import { describe, it, expect } from "vitest";
import { buildSlot, SLOTS } from "@/modules/bookings/bookings.rules";
import { bookingBody, purchaseBody } from "@/modules/bookings/bookings.validation";
import { vehicleJsonLd, breadcrumbJsonLd, safeJson } from "@/lib/jsonld";
const NOW = new Date("2026-12-09T06:00:00Z"); // 11:30 IST
const uuid = "5f0c3b3e-1c1e-4f6c-9a53-2f5e5a1d9c11";
describe("buildSlot", () => {
  it("builds an IST time", () => expect(buildSlot("2026-12-12", 10, NOW).toISOString()).toBe("2026-12-12T04:30:00.000Z"));
  it("rejects slots under 3 hours away", () => expect(() => buildSlot("2026-12-09", 12, NOW)).toThrow(/3 hours/));
  it("rejects the past", () => expect(() => buildSlot("2026-12-01", 10, NOW)).toThrow());
  it("rejects more than 60 days ahead", () => expect(() => buildSlot("2027-03-01", 10, NOW)).toThrow(/60 days/));
  it("rejects impossible dates and hours", () => { expect(() => buildSlot("2026-02-31", 10, NOW)).toThrow(); expect(() => buildSlot("12/12/2026", 10, NOW)).toThrow(); expect(() => buildSlot("2026-12-12", 3, NOW)).toThrow(); });
  it("offers business-hour slots only", () => expect(SLOTS.every((h) => h >= 9 && h + 2 <= 20)).toBe(true));
});
describe("bookingBody / purchaseBody", () => {
  it("rejects a bad vehicle id", () => expect(bookingBody.safeParse({ vehicleId: "x", date: "2099-01-01", slot: "10" }).success).toBe(false));
  it("purchaseBody treats empty offer as none", () => { const p = purchaseBody.parse({ vehicleId: uuid, offeredPrice: "", note: "" }); expect(p.offeredPrice).toBeUndefined(); expect(p.note).toBeUndefined(); });
  it("purchaseBody rejects negative or huge offers and long notes", () => { for (const o of ["-5", "0", "99999999999"]) expect(purchaseBody.safeParse({ vehicleId: uuid, offeredPrice: o }).success).toBe(false); expect(purchaseBody.safeParse({ vehicleId: uuid, note: "x".repeat(501) }).success).toBe(false); });
});
describe("structured data", () => {
  const v = { name: "2021 Honda City VX", url: "https://x.test/cars/a", brand: "Honda", model: "City", year: 2021, km: 34000, fuel: "petrol", transmission: "automatic", price: 985000 };
  it("uses real values and no invented ratings", () => { const j = vehicleJsonLd(v) as any; expect(j["@type"]).toBe("Car"); expect(j.offers.price).toBe("985000"); expect(j.offers.priceCurrency).toBe("INR"); expect(JSON.stringify(j)).not.toMatch(/aggregateRating|review/i); });
  it("omits the offer when there is no price", () => expect((vehicleJsonLd({ ...v, price: 0 }) as any).offers).toBeUndefined());
  it("builds ordered breadcrumbs", () => expect((breadcrumbJsonLd([{ name: "A", url: "u1" }, { name: "B", url: "u2" }]) as any).itemListElement.map((i: any) => i.position)).toEqual([1, 2]));
  it("cannot be used to break out of the script tag", () => expect(safeJson({ d: "</script><script>alert(1)</script>" })).not.toContain("<"));
});
