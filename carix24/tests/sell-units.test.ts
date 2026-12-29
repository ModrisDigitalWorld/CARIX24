import { describe, it, expect } from "vitest";
import { signParams, isValidPublicId, photoFolder } from "@/lib/cloudinary-sign";
import { detectFileType } from "@/lib/filetype";
import { slugify, vehicleSlug } from "@/lib/slug";
import { submitSchema, draftPatch, rtoFromRegistration, normaliseReg } from "@/modules/sell/sell.validation";
import { canMoveBooking } from "@/modules/bookings/bookings.rules";
import { canMovePurchase } from "@/modules/purchase-requests/purchase.rules";
import { createHash } from "node:crypto";

const V = "5f0c3b3e-1c1e-4f6c-9a53-2f5e5a1d9c11";
describe("cloudinary signing", () => {
  it("sorts params, appends the secret and hashes with SHA-1", () => expect(signParams({ timestamp: 5, folder: "a/b", allowed_formats: "jpg" }, "SECRET")).toBe(createHash("sha1").update("allowed_formats=jpg&folder=a/b&timestamp=5SECRET").digest("hex")));
  it("changes when any signed value changes", () => { const a = signParams({ folder: "x", timestamp: 1 }, "s"); expect(signParams({ folder: "y", timestamp: 1 }, "s")).not.toBe(a); expect(signParams({ folder: "x", timestamp: 1 }, "t")).not.toBe(a); });
  it("accepts only ids inside the vehicle's own folder", () => {
    expect(isValidPublicId(V, "front", `${photoFolder(V, "front")}/abc123`)).toBe(true);
    for (const bad of [`carix24/vehicles/OTHER/front/abc`, `${photoFolder(V, "rear")}/abc`, `${photoFolder(V, "front")}/../../x`, `${photoFolder(V, "front")}/a b`, photoFolder(V, "front")]) expect(isValidPublicId(V, "front", bad)).toBe(false);
  });
});
describe("file type sniffing", () => {
  const pad = (b: number[]) => Uint8Array.from([...b, ...new Array(16).fill(0)]);
  it("recognises real files", () => { expect(detectFileType(pad([0x25, 0x50, 0x44, 0x46, 0x2d]))).toBe("pdf"); expect(detectFileType(pad([0xff, 0xd8, 0xff, 0xe0]))).toBe("jpeg"); expect(detectFileType(pad([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("png"); expect(detectFileType(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0]))).toBe("webp"); });
  it("rejects disguised or tiny files", () => { expect(detectFileType(new TextEncoder().encode("<html><script>alert(1)</script></html>"))).toBeNull(); expect(detectFileType(new TextEncoder().encode("MZ\x90\x00 fake exe pretending to be a pdf"))).toBeNull(); expect(detectFileType(Uint8Array.from([0xff, 0xd8]))).toBeNull(); });
});
describe("slugs", () => {
  it("slugifies", () => { expect(slugify("Maruti Suzuki  Swift!!")).toBe("maruti-suzuki-swift"); expect(slugify("Škoda Kushaq")).toBe("skoda-kushaq"); });
  it("builds vehicle slugs", () => expect(vehicleSlug([2021, "Honda", "City", "VX CVT"], "a1b2c3")).toBe("2021-honda-city-vx-cvt-a1b2c3"));
});
describe("registration helpers", () => {
  it("normalises and derives RTO", () => { expect(normaliseReg("hr 05-ab 1234")).toBe("HR05AB1234"); expect(rtoFromRegistration("HR05AB1234")).toBe("HR05"); expect(rtoFromRegistration("dl4cab1234")).toBe("DL04"); expect(rtoFromRegistration("garbage")).toBeNull(); });
});
const base = { brandId: V, modelId: V, variantId: V, manufacturingYear: 2020, registrationYear: 2020, registrationNumber: "hr05 ab 1234", kmDriven: 30000, ownershipCount: 1, colour: "White", insuranceType: "comprehensive", insuranceValidUntil: "2027-01-01", expectedPrice: 650000, city: "Chandigarh" };
describe("submitSchema", () => {
  it("accepts and normalises a complete listing", () => { const r = submitSchema.parse(base); expect(r.registrationNumber).toBe("HR05AB1234"); expect(r.colour).toBe("white"); expect(r.features).toEqual([]); });
  const bad = (o: object) => submitSchema.safeParse({ ...base, ...o }).success;
  it("rejects bad registration, year order, price, km, owners, colour, city", () => {
    expect(bad({ registrationNumber: "12345" })).toBe(false); expect(bad({ registrationYear: 2019 })).toBe(false); expect(bad({ expectedPrice: 100 })).toBe(false); expect(bad({ kmDriven: -1 })).toBe(false);
    expect(bad({ ownershipCount: 9 })).toBe(false); expect(bad({ colour: "plaid" })).toBe(false); expect(bad({ city: "Mars" })).toBe(false); expect(bad({ manufacturingYear: 1800 })).toBe(false);
  });
  it("requires insurance expiry unless there is no insurance", () => { expect(bad({ insuranceValidUntil: undefined })).toBe(false); expect(bad({ insuranceType: "none", insuranceValidUntil: undefined })).toBe(true); });
  it("draftPatch is lenient but typed, and drops unknown keys", () => { const p = draftPatch.parse({ registrationNumber: "hr0", kmDriven: "", hack: "x", expectedPrice: "5000" }); expect(p).toEqual({ registrationNumber: "hr0", expectedPrice: 5000 }); });
});
describe("transition tables", () => {
  it("bookings", () => { expect(canMoveBooking("requested", "confirmed")).toBe(true); expect(canMoveBooking("completed", "cancelled")).toBe(false); expect(canMoveBooking("cancelled", "confirmed")).toBe(false); });
  it("purchases", () => { expect(canMovePurchase("new", "assigned")).toBe(true); expect(canMovePurchase("new", "completed")).toBe(false); expect(canMovePurchase("completed", "cancelled")).toBe(false); });
});
