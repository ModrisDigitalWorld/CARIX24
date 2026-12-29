import { describe, it, expect } from "vitest";
import { parseFilters } from "@/modules/vehicles/vehicles.filters";
describe("parseFilters", () => {
  it("returns safe defaults", () => { const f = parseFilters({}); expect(f).toMatchObject({ brands: [], fuel: [], sort: "relevance", page: 1 }); expect(f.priceMin).toBeUndefined(); });
  it("accepts repeated and comma-separated lists", () => { expect(parseFilters({ fuel: ["petrol", "diesel"] }).fuel).toEqual(["petrol", "diesel"]); expect(parseFilters({ fuel: "petrol,cng" }).fuel).toEqual(["petrol", "cng"]); });
  it("drops unknown enum values", () => { expect(parseFilters({ fuel: "petrol,steam" }).fuel).toEqual(["petrol"]); expect(parseFilters({ body: "tank" }).body).toEqual([]); });
  it("treats empty form fields as unset (not zero)", () => { const f = parseFilters({ priceMin: "", priceMax: "800000" }); expect(f.priceMin).toBeUndefined(); expect(f.priceMax).toBe(800000); });
  it("ignores junk numbers", () => { const f = parseFilters({ priceMax: "abc", kmMax: "-5", page: "0", yearMin: "1.5" }); expect([f.priceMax, f.kmMax, f.yearMin]).toEqual([undefined, undefined, undefined]); expect(f.page).toBe(1); });
  it("validates sort, seller type and hub id", () => { expect(parseFilters({ sort: "hack" }).sort).toBe("relevance"); expect(parseFilters({ sort: "price_asc" }).sort).toBe("price_asc"); expect(parseFilters({ sellerType: "x" }).sellerType).toBeUndefined(); expect(parseFilters({ hub: "not-a-uuid" }).hub).toBeUndefined(); });
  it("neutralises hostile brand slugs", () => expect(parseFilters({ brand: "maruti-suzuki,'; drop table--" }).brands).toEqual(["maruti-suzuki"]));
  it("deduplicates and caps lists", () => { expect(parseFilters({ brand: "a,a,a" }).brands).toEqual(["a"]); expect(parseFilters({ brand: Array.from({ length: 50 }, (_, i) => `b${i}`).join(",") }).brands).toHaveLength(20); });
  it("reads page", () => expect(parseFilters({ page: "3" }).page).toBe(3));
});
