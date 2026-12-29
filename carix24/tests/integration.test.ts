// import { describe, it, expect, beforeAll, vi } from "vitest";
// vi.mock("server-only", () => ({}));
// vi.mock("@/lib/db", async () => ({ db: await (await import("./helpers/db")).makeDb() }));

// import { eq } from "drizzle-orm";
// import { db } from "@/lib/db";
// import * as s from "@/db/schema";
// import { HttpError } from "@/lib/api";
// import * as auth from "@/modules/auth/auth.service";
// import { parseFilters } from "@/modules/vehicles/vehicles.filters";
// import { searchVehicles, carsByIds, brandFacets } from "@/modules/vehicles/vehicles.search";
// import { changeStatus } from "@/modules/vehicles/vehicles.repository";
// import { canTransition } from "@/modules/vehicles/vehicles.rules";
// import { updateStatus } from "@/modules/vehicles/vehicles.service";
// import { getPublishedVehicle } from "@/modules/vehicles/vehicles.details";
// import { createBooking, cancelBooking, listBookings } from "@/modules/bookings/bookings.service";
// import { createPurchaseRequest, cancelPurchaseRequest, listPurchaseRequests } from "@/modules/purchase-requests/purchase.service";
// import { toggleFavorite, favoriteIds } from "@/modules/favorites/favorites.service";

// const F = (o: Record<string, string> = {}) => parseFilters(o);
// const rejects = async (p: Promise<unknown>, status: number) => { try { await p; } catch (e) { expect(e).toBeInstanceOf(HttpError); expect((e as HttpError).status).toBe(status); return; } throw new Error("expected rejection"); };
// const day = (n: number) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10);
// const ids: Record<string, string> = {};
// let n = 0; const ip = () => `10.0.0.${++n}`;

// beforeAll(async () => {
//   await db.insert(s.roles).values(["super_admin", "admin", "staff", "buyer", "seller", "dealer"].map((name) => ({ name })));
//   const [honda, maruti] = await db.insert(s.brands).values([{ name: "Honda", slug: "honda" }, { name: "Maruti Suzuki", slug: "maruti-suzuki" }]).returning();
//   const [city, swift] = await db.insert(s.carModels).values([{ brandId: honda.id, name: "City", slug: "city", bodyType: "sedan" }, { brandId: maruti.id, name: "Swift", slug: "swift", bodyType: "hatchback" }]).returning();
//   const [vCity, vSwift, vEv] = await db.insert(s.carVariants).values([
//     { modelId: city.id, name: "VX CVT", fuelType: "petrol", transmission: "automatic", engineCc: 1498, seats: 5 },
//     { modelId: swift.id, name: "ZXI", fuelType: "petrol", transmission: "manual", seats: 5 },
//     { modelId: swift.id, name: "EV", fuelType: "electric", transmission: "automatic", seats: 5 }]).returning();
//   const [owner] = await db.insert(s.users).values({ email: "owner@x.test", name: "Owner", status: "active" }).returning();
//   const [hub] = await db.insert(s.hubs).values({ name: "City Mall Hub", city: "Chandigarh" }).returning();
//   const base = { ownerUserId: owner.id, kmDriven: 30000, expectedPrice: "500000" };
//   const rows = await db.insert(s.vehicles).values([
//     { ...base, slug: "city-1", variantId: vCity.id, manufacturingYear: 2021, sellingPrice: "985000", city: "Chandigarh", hubId: hub.id, status: "published", colour: "White", badge: "certified", publishedAt: new Date("2026-01-01"), isFeatured: true },
//     { ...base, slug: "swift-1", variantId: vSwift.id, manufacturingYear: 2018, kmDriven: 80000, sellingPrice: "395000", city: "Karnal", status: "published", colour: "Red", ownershipCount: 2, publishedAt: new Date("2026-02-01") },
//     { ...base, slug: "swift-ev", variantId: vEv.id, manufacturingYear: 2024, sellingPrice: "1450000", city: "Delhi NCR", status: "published", dealerId: "6b0f2d3c-0000-4000-8000-000000000001", publishedAt: new Date("2026-03-01") },
//     { ...base, slug: "pending-1", variantId: vCity.id, manufacturingYear: 2020, sellingPrice: "700000", city: "Chandigarh", status: "pending" }]).returning();
//   for (const r of rows) ids[r.slug] = r.id; ids.owner = owner.id; ids.hub = hub.id;
//   await db.insert(s.vehicleImages).values([{ vehicleId: ids["city-1"], url: "https://img/a.jpg", publicId: "a", category: "gallery", displayOrder: 2 }, { vehicleId: ids["city-1"], url: "https://img/p.jpg", publicId: "p", category: "front", displayOrder: 1, isPrimary: true }]);
//   await db.insert(s.vehicleFeatures).values({ vehicleId: ids["city-1"], category: "safety", name: "Airbags", isTop: true });
// });

// describe("registration and login (real SQL)", () => {
//   const input = { name: "Asha", email: "asha@x.test", phone: "9876543210", password: "Sup3rSecret99", role: "buyer" as const };
//   it("registers, hashes the password and assigns the role", async () => {
//     const u = await auth.register(input, ip()); expect(u.role).toBe("buyer");
//     const [row] = await db.select().from(s.users).where(eq(s.users.id, u.id)); expect(row.passwordHash).toMatch(/^\$2[aby]\$/); expect(row.passwordHash).not.toContain("Sup3r"); ids.buyer = u.id;
//   });
//   it("rejects a duplicate email or phone with 409", async () => { await rejects(auth.register(input, ip()), 409); await rejects(auth.register({ ...input, email: "other@x.test" }, ip()), 409); });
//   it("creates dealer and seller profile rows", async () => {
//     const d = await auth.register({ ...input, email: "d@x.test", phone: "9876543211", role: "dealer", businessName: "Karnal Motors" }, ip());
//     expect((await db.select().from(s.dealers).where(eq(s.dealers.userId, d.id)))[0].businessName).toBe("Karnal Motors");
//     const sl = await auth.register({ ...input, email: "s@x.test", phone: "9876543212", role: "seller" }, ip());
//     expect((await db.select().from(s.sellers).where(eq(s.sellers.userId, sl.id))).length).toBe(1);
//   });
//   it("logs in with the right password only", async () => {
//     expect((await auth.login("asha@x.test", input.password, ip())).role).toBe("buyer");
//     await rejects(auth.login("asha@x.test", "wrong-password-1", ip()), 401); await rejects(auth.login("nobody@x.test", "whatever-123", ip()), 401);
//   });
//   it("locks the account after 5 failures, even for the right password", async () => {
//     await auth.register({ ...input, email: "lock@x.test", phone: "9876543299" }, ip());
//     for (let i = 0; i < 5; i++) await rejects(auth.login("lock@x.test", "bad-password-1", ip()), 401);
//     await rejects(auth.login("lock@x.test", input.password, ip()), 429);
//   });
//   it("rate-limits by IP", async () => { const same = "203.0.113.9"; for (let i = 0; i < 20; i++) await auth.login("nobody@x.test", "whatever-123", same).catch(() => {}); await rejects(auth.login("nobody@x.test", "whatever-123", same), 429); });
//   it("blocks staff accounts from the public login", async () => {
//     const [admin] = await db.insert(s.users).values({ email: "adm@x.test", name: "Adm", passwordHash: "$2a$12$" + "a".repeat(53), status: "active" }).returning();
//     const [role] = await db.select().from(s.roles).where(eq(s.roles.name, "admin")); await db.insert(s.userRoles).values({ userId: admin.id, roleId: role.id });
//     await rejects(auth.login("adm@x.test", "anything-1234", ip()), 401);
//   });
// });

// describe("phone OTP", () => {
//   it("verifies with the right code, rejects wrong codes, locks after 5 tries", async () => {
//     const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
//     await auth.startPhoneVerification(ids.buyer);
//     const code = /OTP for \d+: (\d{6})/.exec(String(warn.mock.calls.at(-1)?.[0]))![1];
//     await rejects(auth.verifyPhone(ids.buyer, code === "000000" ? "111111" : "000000"), 400);
//     await auth.verifyPhone(ids.buyer, code);
//     const [u] = await db.select().from(s.users).where(eq(s.users.id, ids.buyer)); expect(u.phoneVerifiedAt).not.toBeNull(); expect(u.status).toBe("active");
//     await rejects(auth.verifyPhone(ids.buyer, code), 400); // single use
//     const [fresh] = await db.insert(s.users).values({ email: "o@x.test", name: "O", phone: "9000000001" }).returning();
//     await auth.startPhoneVerification(fresh.id);
//     for (let i = 0; i < 5; i++) await rejects(auth.verifyPhone(fresh.id, "000000"), 400);
//     await rejects(auth.verifyPhone(fresh.id, "000000"), 429); warn.mockRestore();
//   });
// });

// describe("vehicle search (SQL filtering)", () => {
//   const slugs = async (f: ReturnType<typeof F>) => (await searchVehicles(f)).rows.map((r) => r.slug).sort();
//   it("returns only published cars", async () => expect(await slugs(F())).toEqual(["city-1", "swift-1", "swift-ev"]));
//   it("filters by fuel, price, year, km, brand, city, body, transmission", async () => {
//     expect(await slugs(F({ fuel: "electric" }))).toEqual(["swift-ev"]); expect(await slugs(F({ priceMax: "500000" }))).toEqual(["swift-1"]);
//     expect(await slugs(F({ priceMin: "900000", priceMax: "1000000" }))).toEqual(["city-1"]); expect(await slugs(F({ yearMin: "2020" }))).toEqual(["city-1", "swift-ev"]);
//     expect(await slugs(F({ kmMax: "50000" }))).toEqual(["city-1", "swift-ev"]); expect(await slugs(F({ brand: "honda" }))).toEqual(["city-1"]);
//     expect(await slugs(F({ city: "karnal" }))).toEqual(["swift-1"]); expect(await slugs(F({ body: "hatchback" }))).toEqual(["swift-1", "swift-ev"]);
//     expect(await slugs(F({ transmission: "manual" }))).toEqual(["swift-1"]);
//   });
//   it("filters by colour, owners, seller type, hub and text", async () => {
//     expect(await slugs(F({ colour: "red" }))).toEqual(["swift-1"]); expect(await slugs(F({ ownerMax: "1" }))).toEqual(["city-1", "swift-ev"]);
//     expect(await slugs(F({ sellerType: "dealer" }))).toEqual(["swift-ev"]); expect(await slugs(F({ sellerType: "individual" }))).toEqual(["city-1", "swift-1"]);
//     expect(await slugs(F({ hub: ids.hub }))).toEqual(["city-1"]); expect(await slugs(F({ q: "swi" }))).toEqual(["swift-1", "swift-ev"]);
//   });
//   it("combines filters and treats LIKE wildcards literally", async () => { expect(await slugs(F({ fuel: "petrol", priceMax: "500000" }))).toEqual(["swift-1"]); expect(await slugs(F({ q: "%" }))).toEqual([]); });
//   it("sorts and paginates in SQL", async () => {
//     expect((await searchVehicles(F({ sort: "price_asc" }))).rows.map((r) => r.slug)).toEqual(["swift-1", "city-1", "swift-ev"]);
//     expect((await searchVehicles(F({ sort: "price_desc" }))).rows[0].slug).toBe("swift-ev"); expect((await searchVehicles(F({ sort: "newest" }))).rows[0].slug).toBe("swift-ev");
//     const p = await searchVehicles(F({ page: "2" }), 2); expect(p.rows).toHaveLength(1); expect(p.total).toBe(3); expect(p.pages).toBe(2);
//   });
//   it("returns card data with the primary image and numeric price", async () => { const c = (await searchVehicles(F({ brand: "honda" }))).rows[0]; expect(c.image).toBe("https://img/p.jpg"); expect(c.price).toBe(985000); expect(c.hub).toBe("City Mall Hub"); expect(c.badge).toBe("certified"); });
//   it("lists brand facets with counts", async () => expect(await brandFacets()).toEqual(expect.arrayContaining([{ slug: "maruti-suzuki", name: "Maruti Suzuki", count: 2 }, { slug: "honda", name: "Honda", count: 1 }])));
// });

// describe("public car details", () => {
//   it("returns details, ordered images and features", async () => {
//     const v = (await getPublishedVehicle("city-1", false))!; expect(v.images.map((i) => i.url)).toEqual(["https://img/p.jpg", "https://img/a.jpg"]); expect(v.features[0].name).toBe("Airbags"); expect(v.seller).toBe("individual");
//   });
//   it("never exposes owner or private fields", async () => {
//     const v = (await getPublishedVehicle("city-1", false))! as Record<string, unknown>;
//     for (const k of ["ownerUserId", "owner", "registrationNumber", "email", "phone", "dealerId", "expectedPrice"]) expect(k in v).toBe(false);
//     expect(JSON.stringify(v)).not.toContain("owner@x.test");
//   });
//   it("hides unpublished and unknown cars", async () => { expect(await getPublishedVehicle("pending-1", false)).toBeNull(); expect(await getPublishedVehicle("nope", false)).toBeNull(); });
//   it("counts views", async () => { await getPublishedVehicle("swift-1"); await new Promise((r) => setTimeout(r, 100)); const [r] = await db.select().from(s.vehicles).where(eq(s.vehicles.slug, "swift-1")); expect(r.viewCount).toBe(1); });
// });

// describe("admin approval workflow (transaction)", () => {
//   it("publishes a pending car and writes history and audit rows", async () => {
//     await updateStatus(ids["pending-1"], "published", ids.owner, "looks good", "1.2.3.4");
//     const [v] = await db.select().from(s.vehicles).where(eq(s.vehicles.id, ids["pending-1"])); expect(v.status).toBe("published"); expect(v.publishedAt).not.toBeNull();
//     const h = await db.select().from(s.vehicleStatusHistory).where(eq(s.vehicleStatusHistory.vehicleId, ids["pending-1"])); expect(h[0]).toMatchObject({ fromStatus: "pending", toStatus: "published", note: "looks good" });
//     expect((await db.select().from(s.auditLogs).where(eq(s.auditLogs.entityId, ids["pending-1"])))[0].action).toBe("vehicle.status.published");
//     expect(await slugsOf()).toContain("pending-1");
//   });
//   it("rejects illegal transitions with 409 and changes nothing", async () => {
//     await updateStatus(ids["pending-1"], "sold", ids.owner); await rejects(updateStatus(ids["pending-1"], "published", ids.owner), 409);
//     expect((await db.select().from(s.vehicleStatusHistory).where(eq(s.vehicleStatusHistory.vehicleId, ids["pending-1"]))).length).toBe(2);
//     expect(await slugsOf()).not.toContain("pending-1");
//   });
//   it("returns 404 for unknown ids", async () => rejects(updateStatus("00000000-0000-4000-8000-000000000000", "published", ids.owner), 404));
//   it("repository honours the rule callback", async () => expect(await changeStatus(ids["swift-1"], "rejected", ids.owner, canTransition)).toEqual({ invalid: "published" }));
//   const slugsOf = async () => (await searchVehicles(F())).rows.map((r) => r.slug);
// });

// describe("favorites", () => {
//   it("toggles on and off and lists in order", async () => {
//     expect(await toggleFavorite(ids.buyer, ids["city-1"])).toBe(true); expect(await toggleFavorite(ids.buyer, ids["swift-1"])).toBe(true);
//     expect(await favoriteIds(ids.buyer)).toEqual([ids["swift-1"], ids["city-1"]]); expect((await carsByIds(await favoriteIds(ids.buyer))).map((c) => c.slug)).toEqual(["swift-1", "city-1"]);
//     expect(await toggleFavorite(ids.buyer, ids["city-1"])).toBe(false); expect(await favoriteIds(ids.buyer)).toEqual([ids["swift-1"]]);
//   });
//   it("cannot save an unavailable car", async () => rejects(toggleFavorite(ids.buyer, ids["pending-1"]), 404));
// });

// describe("test-drive bookings", () => {
//   const input = (vehicleId: string, d = day(3)) => ({ vehicleId, date: d, slot: 10 });
//   it("creates a booking with history", async () => {
//     const b = await createBooking(ids.buyer, input(ids["city-1"])); expect(b.status).toBe("requested");
//     expect((await db.select().from(s.bookingStatusHistory).where(eq(s.bookingStatusHistory.bookingId, b.id)))[0].toStatus).toBe("requested"); expect((await listBookings(ids.buyer))).toHaveLength(1);
//   });
//   it("blocks a second open booking for the same car (409), allows another car", async () => { await rejects(createBooking(ids.buyer, input(ids["city-1"], day(4))), 409); await createBooking(ids.buyer, input(ids["swift-1"])); });
//   it("blocks unavailable cars, own listings and past slots", async () => {
//     await rejects(createBooking(ids.buyer, input("00000000-0000-4000-8000-000000000000")), 404);
//     await rejects(createBooking(ids.owner, input(ids["city-1"])), 400); await expect(createBooking(ids.buyer, input(ids["swift-ev"], day(-1)))).rejects.toThrow();
//   });
//   it("lets the buyer cancel, then book again; others cannot cancel", async () => {
//     const [b] = await listBookings(ids.buyer); await rejects(cancelBooking(ids.owner, b.id), 404); await cancelBooking(ids.buyer, b.id); await rejects(cancelBooking(ids.buyer, b.id), 404);
//     await createBooking(ids.buyer, input(ids[b.slug === "city-1" ? "city-1" : "swift-1"], day(5)));
//   });
// });

// describe("purchase requests", () => {
//   it("creates one with history, and blocks duplicates", async () => {
//     const r = await createPurchaseRequest(ids.buyer, { vehicleId: ids["city-1"], offeredPrice: 900000, note: "Cash buyer" }); expect(r.status).toBe("new"); expect(r.offeredPrice).toBe("900000.00");
//     expect((await db.select().from(s.purchaseRequestHistory).where(eq(s.purchaseRequestHistory.requestId, r.id))).length).toBe(1);
//     await rejects(createPurchaseRequest(ids.buyer, { vehicleId: ids["city-1"] }), 409);
//   });
//   it("blocks own listing and unavailable cars", async () => { await rejects(createPurchaseRequest(ids.owner, { vehicleId: ids["city-1"] }), 400); await rejects(createPurchaseRequest(ids.buyer, { vehicleId: "00000000-0000-4000-8000-000000000000" }), 404); });
//   it("cancels only your own open request, then allows a new one", async () => {
//     const [r] = await listPurchaseRequests(ids.buyer); await rejects(cancelPurchaseRequest(ids.owner, r.id), 404); await cancelPurchaseRequest(ids.buyer, r.id);
//     expect((await listPurchaseRequests(ids.buyer))[0].status).toBe("cancelled"); await createPurchaseRequest(ids.buyer, { vehicleId: ids["city-1"] });
//   });
// });



import { describe, it, expect, beforeAll, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", async () => ({ db: await (await import("./helpers/db")).makeDb() }));

import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import * as s from "@/db/schema";
import { HttpError } from "@/lib/api";
import * as auth from "@/modules/auth/auth.service";
import { parseFilters } from "@/modules/vehicles/vehicles.filters";
import { searchVehicles, carsByIds, brandFacets } from "@/modules/vehicles/vehicles.search";
import { changeStatus } from "@/modules/vehicles/vehicles.repository";
import { canTransition } from "@/modules/vehicles/vehicles.rules";
import { updateStatus } from "@/modules/vehicles/vehicles.service";
import { getPublishedVehicle } from "@/modules/vehicles/vehicles.details";
import { createBooking, cancelBooking, listBookings } from "@/modules/bookings/bookings.service";
import { createPurchaseRequest, cancelPurchaseRequest, listPurchaseRequests } from "@/modules/purchase-requests/purchase.service";
import { toggleFavorite, favoriteIds } from "@/modules/favorites/favorites.service";

const F = (o: Record<string, string> = {}) => parseFilters(o);
const rejects = async (p: Promise<unknown>, status: number) => { try { await p; } catch (e) { expect(e).toBeInstanceOf(HttpError); expect((e as HttpError).status).toBe(status); return; } throw new Error("expected rejection"); };
const day = (n: number) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10);
const ids: Record<string, string> = {};
let n = 0; const ip = () => `10.0.0.${++n}`;

beforeAll(async () => {
  await db.insert(s.roles).values(["super_admin", "admin", "staff", "buyer", "seller", "dealer"].map((name) => ({ name })));
  const [honda, maruti] = await db.insert(s.brands).values([{ name: "Honda", slug: "honda" }, { name: "Maruti Suzuki", slug: "maruti-suzuki" }]).returning();
  const [city, swift] = await db.insert(s.carModels).values([{ brandId: honda.id, name: "City", slug: "city", bodyType: "sedan" }, { brandId: maruti.id, name: "Swift", slug: "swift", bodyType: "hatchback" }]).returning();
  const [vCity, vSwift, vEv] = await db.insert(s.carVariants).values([
    { modelId: city.id, name: "VX CVT", fuelType: "petrol", transmission: "automatic", engineCc: 1498, seats: 5 },
    { modelId: swift.id, name: "ZXI", fuelType: "petrol", transmission: "manual", seats: 5 },
    { modelId: swift.id, name: "EV", fuelType: "electric", transmission: "automatic", seats: 5 }]).returning();
  const [owner] = await db.insert(s.users).values({ email: "owner@x.test", name: "Owner", status: "active" }).returning();
  const [hub] = await db.insert(s.hubs).values({ name: "City Mall Hub", city: "Chandigarh" }).returning();
  const base = { ownerUserId: owner.id, kmDriven: 30000, expectedPrice: "500000" };
  const rows = await db.insert(s.vehicles).values([
    { ...base, slug: "city-1", variantId: vCity.id, manufacturingYear: 2021, sellingPrice: "985000", city: "Chandigarh", hubId: hub.id, status: "published", colour: "White", badge: "certified", publishedAt: new Date("2026-01-01"), isFeatured: true },
    { ...base, slug: "swift-1", variantId: vSwift.id, manufacturingYear: 2018, kmDriven: 80000, sellingPrice: "395000", city: "Karnal", status: "published", colour: "Red", ownershipCount: 2, publishedAt: new Date("2026-02-01") },
    { ...base, slug: "swift-ev", variantId: vEv.id, manufacturingYear: 2024, sellingPrice: "1450000", city: "Delhi NCR", status: "published", dealerId: "6b0f2d3c-0000-4000-8000-000000000001", publishedAt: new Date("2026-03-01") },
    { ...base, slug: "pending-1", variantId: vCity.id, manufacturingYear: 2020, sellingPrice: "700000", city: "Chandigarh", status: "pending" }]).returning();
  for (const r of rows) ids[r.slug] = r.id; ids.owner = owner.id; ids.hub = hub.id;
  await db.insert(s.vehicleImages).values([{ vehicleId: ids["city-1"], url: "https://img/a.jpg", publicId: "a", category: "gallery", displayOrder: 2 }, { vehicleId: ids["city-1"], url: "https://img/p.jpg", publicId: "p", category: "front", displayOrder: 1, isPrimary: true }]);
  await db.insert(s.vehicleFeatures).values({ vehicleId: ids["city-1"], category: "safety", name: "Airbags", isTop: true });
});

describe("registration and login (real SQL)", () => {
  const input = { name: "Asha", email: "asha@x.test", phone: "9876543210", password: "Sup3rSecret99", role: "buyer" as const };
  it("registers, hashes the password and assigns the role", async () => {
    const u = await auth.register(input, ip()); expect(u.role).toBe("buyer");
    const [row] = await db.select().from(s.users).where(eq(s.users.id, u.id)); expect(row.passwordHash).toMatch(/^\$2[aby]\$/); expect(row.passwordHash).not.toContain("Sup3r"); ids.buyer = u.id;
  });
  it("rejects a duplicate email or phone with 409", async () => { await rejects(auth.register(input, ip()), 409); await rejects(auth.register({ ...input, email: "other@x.test" }, ip()), 409); });
  it("creates dealer and seller profile rows", async () => {
    const d = await auth.register({ ...input, email: "d@x.test", phone: "9876543211", role: "dealer", businessName: "Karnal Motors" }, ip());
    expect((await db.select().from(s.dealers).where(eq(s.dealers.userId, d.id)))[0].businessName).toBe("Karnal Motors");
    const sl = await auth.register({ ...input, email: "s@x.test", phone: "9876543212", role: "seller" }, ip());
    expect((await db.select().from(s.sellers).where(eq(s.sellers.userId, sl.id))).length).toBe(1);
  });
  it("logs in with the right password only", async () => {
    expect((await auth.login("asha@x.test", input.password, ip())).role).toBe("buyer");
    await rejects(auth.login("asha@x.test", "wrong-password-1", ip()), 401); await rejects(auth.login("nobody@x.test", "whatever-123", ip()), 401);
  });
  it("locks the account after 5 failures, even for the right password", async () => {
    await auth.register({ ...input, email: "lock@x.test", phone: "9876543299" }, ip());
    for (let i = 0; i < 5; i++) await rejects(auth.login("lock@x.test", "bad-password-1", ip()), 401);
    await rejects(auth.login("lock@x.test", input.password, ip()), 429);
  });
  it("rate-limits by IP", async () => { const same = "203.0.113.9"; for (let i = 0; i < 20; i++) await auth.login("nobody@x.test", "whatever-123", same).catch(() => {}); await rejects(auth.login("nobody@x.test", "whatever-123", same), 429); });
  it("blocks staff accounts from the public login", async () => {
    const [admin] = await db.insert(s.users).values({ email: "adm@x.test", name: "Adm", passwordHash: "$2a$12$" + "a".repeat(53), status: "active" }).returning();
    const [role] = await db.select().from(s.roles).where(eq(s.roles.name, "admin")); await db.insert(s.userRoles).values({ userId: admin.id, roleId: role.id });
    await rejects(auth.login("adm@x.test", "anything-1234", ip()), 401);
  });
});

describe("phone OTP", () => {
  it("verifies with the right code, rejects wrong codes, locks after 5 tries", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await auth.startPhoneVerification(ids.buyer);
    const code = /OTP for \d+: (\d{6})/.exec(String(warn.mock.calls.at(-1)?.[0]))![1];
    await rejects(auth.verifyPhone(ids.buyer, code === "000000" ? "111111" : "000000"), 400);
    await auth.verifyPhone(ids.buyer, code);
    const [u] = await db.select().from(s.users).where(eq(s.users.id, ids.buyer)); expect(u.phoneVerifiedAt).not.toBeNull(); expect(u.status).toBe("active");
    await rejects(auth.verifyPhone(ids.buyer, code), 400); // single use
    const [fresh] = await db.insert(s.users).values({ email: "o@x.test", name: "O", phone: "9000000001" }).returning();
    await auth.startPhoneVerification(fresh.id);
    for (let i = 0; i < 5; i++) await rejects(auth.verifyPhone(fresh.id, "000000"), 400);
    await rejects(auth.verifyPhone(fresh.id, "000000"), 429); warn.mockRestore();
  });
});

describe("vehicle search (SQL filtering)", () => {
  const slugs = async (f: ReturnType<typeof F>) => (await searchVehicles(f)).rows.map((r) => r.slug).sort();
  it("returns only published cars", async () => expect(await slugs(F())).toEqual(["city-1", "swift-1", "swift-ev"]));
  it("filters by fuel, price, year, km, brand, city, body, transmission", async () => {
    expect(await slugs(F({ fuel: "electric" }))).toEqual(["swift-ev"]); expect(await slugs(F({ priceMax: "500000" }))).toEqual(["swift-1"]);
    expect(await slugs(F({ priceMin: "900000", priceMax: "1000000" }))).toEqual(["city-1"]); expect(await slugs(F({ yearMin: "2020" }))).toEqual(["city-1", "swift-ev"]);
    expect(await slugs(F({ kmMax: "50000" }))).toEqual(["city-1", "swift-ev"]); expect(await slugs(F({ brand: "honda" }))).toEqual(["city-1"]);
    expect(await slugs(F({ city: "karnal" }))).toEqual(["swift-1"]); expect(await slugs(F({ body: "hatchback" }))).toEqual(["swift-1", "swift-ev"]);
    expect(await slugs(F({ transmission: "manual" }))).toEqual(["swift-1"]);
  });
  it("filters by colour, owners, seller type, hub and text", async () => {
    expect(await slugs(F({ colour: "red" }))).toEqual(["swift-1"]); expect(await slugs(F({ ownerMax: "1" }))).toEqual(["city-1", "swift-ev"]);
    expect(await slugs(F({ sellerType: "dealer" }))).toEqual(["swift-ev"]); expect(await slugs(F({ sellerType: "individual" }))).toEqual(["city-1", "swift-1"]);
    expect(await slugs(F({ hub: ids.hub }))).toEqual(["city-1"]); expect(await slugs(F({ q: "swi" }))).toEqual(["swift-1", "swift-ev"]);
  });
  it("combines filters and treats LIKE wildcards literally", async () => { expect(await slugs(F({ fuel: "petrol", priceMax: "500000" }))).toEqual(["swift-1"]); expect(await slugs(F({ q: "%" }))).toEqual([]); });
  it("sorts and paginates in SQL", async () => {
    expect((await searchVehicles(F({ sort: "price_asc" }))).rows.map((r) => r.slug)).toEqual(["swift-1", "city-1", "swift-ev"]);
    expect((await searchVehicles(F({ sort: "price_desc" }))).rows[0].slug).toBe("swift-ev"); expect((await searchVehicles(F({ sort: "newest" }))).rows[0].slug).toBe("swift-ev");
    const p = await searchVehicles(F({ page: "2" }), 2); expect(p.rows).toHaveLength(1); expect(p.total).toBe(3); expect(p.pages).toBe(2);
  });
  it("returns card data with the primary image and numeric price", async () => { const c = (await searchVehicles(F({ brand: "honda" }))).rows[0]; expect(c.image).toBe("https://img/p.jpg"); expect(c.price).toBe(985000); expect(c.hub).toBe("City Mall Hub"); expect(c.badge).toBe("certified"); });
  it("lists brand facets with counts", async () => expect(await brandFacets()).toEqual(expect.arrayContaining([{ slug: "maruti-suzuki", name: "Maruti Suzuki", count: 2 }, { slug: "honda", name: "Honda", count: 1 }])));
});

describe("public car details", () => {
  it("returns details, ordered images and features", async () => {
    const v = (await getPublishedVehicle("city-1", false))!; expect(v.images.map((i) => i.url)).toEqual(["https://img/p.jpg", "https://img/a.jpg"]); expect(v.features[0].name).toBe("Airbags"); expect(v.seller).toBe("individual");
  });
  it("never exposes owner or private fields", async () => {
    const v = (await getPublishedVehicle("city-1", false))! as Record<string, unknown>;
    for (const k of ["ownerUserId", "owner", "registrationNumber", "email", "phone", "dealerId", "expectedPrice"]) expect(k in v).toBe(false);
    expect(JSON.stringify(v)).not.toContain("owner@x.test");
  });
  it("hides unpublished and unknown cars", async () => { expect(await getPublishedVehicle("pending-1", false)).toBeNull(); expect(await getPublishedVehicle("nope", false)).toBeNull(); });
  it("counts views", async () => { await getPublishedVehicle("swift-1"); await new Promise((r) => setTimeout(r, 100)); const [r] = await db.select().from(s.vehicles).where(eq(s.vehicles.slug, "swift-1")); expect(r.viewCount).toBe(1); });
});

describe("admin approval workflow (transaction)", () => {
  it("publishes a pending car and writes history and audit rows", async () => {
    await updateStatus(ids["pending-1"], "published", ids.owner, "looks good", "1.2.3.4");
    const [v] = await db.select().from(s.vehicles).where(eq(s.vehicles.id, ids["pending-1"])); expect(v.status).toBe("published"); expect(v.publishedAt).not.toBeNull();
    const h = await db.select().from(s.vehicleStatusHistory).where(eq(s.vehicleStatusHistory.vehicleId, ids["pending-1"])); expect(h[0]).toMatchObject({ fromStatus: "pending", toStatus: "published", note: "looks good" });
    expect((await db.select().from(s.auditLogs).where(eq(s.auditLogs.entityId, ids["pending-1"])))[0].action).toBe("vehicle.status.published");
    expect(await slugsOf()).toContain("pending-1");
  });
  it("rejects illegal transitions with 409 and changes nothing", async () => {
    await updateStatus(ids["pending-1"], "sold", ids.owner); await rejects(updateStatus(ids["pending-1"], "published", ids.owner), 409);
    expect((await db.select().from(s.vehicleStatusHistory).where(eq(s.vehicleStatusHistory.vehicleId, ids["pending-1"]))).length).toBe(2);
    expect(await slugsOf()).not.toContain("pending-1");
  });
  it("returns 404 for unknown ids", async () => rejects(updateStatus("00000000-0000-4000-8000-000000000000", "published", ids.owner), 404));
  it("repository honours the rule callback", async () => expect(await changeStatus(ids["swift-1"], "rejected", ids.owner, canTransition)).toEqual({ invalid: "published" }));
  const slugsOf = async () => (await searchVehicles(F())).rows.map((r) => r.slug);
});

describe("favorites", () => {
  it("toggles on and off and lists in order", async () => {
    expect(await toggleFavorite(ids.buyer, ids["city-1"])).toBe(true); expect(await toggleFavorite(ids.buyer, ids["swift-1"])).toBe(true);
    expect(await favoriteIds(ids.buyer)).toEqual([ids["swift-1"], ids["city-1"]]); expect((await carsByIds(await favoriteIds(ids.buyer))).map((c) => c.slug)).toEqual(["swift-1", "city-1"]);
    expect(await toggleFavorite(ids.buyer, ids["city-1"])).toBe(false); expect(await favoriteIds(ids.buyer)).toEqual([ids["swift-1"]]);
  });
  it("cannot save an unavailable car", async () => rejects(toggleFavorite(ids.buyer, ids["pending-1"]), 404));
});

describe("test-drive bookings", () => {
  const input = (vehicleId: string, d = day(3)) => ({ vehicleId, date: d, slot: 10 });
  it("creates a booking with history", async () => {
    const b = await createBooking(ids.buyer, input(ids["city-1"])); expect(b.status).toBe("requested");
    expect((await db.select().from(s.bookingStatusHistory).where(eq(s.bookingStatusHistory.bookingId, b.id)))[0].toStatus).toBe("requested"); expect((await listBookings(ids.buyer))).toHaveLength(1);
  });
  it("blocks a second open booking for the same car (409), allows another car", async () => { await rejects(createBooking(ids.buyer, input(ids["city-1"], day(4))), 409); await createBooking(ids.buyer, input(ids["swift-1"])); });
  it("blocks unavailable cars, own listings and past slots", async () => {
    await rejects(createBooking(ids.buyer, input("00000000-0000-4000-8000-000000000000")), 404);
    await rejects(createBooking(ids.owner, input(ids["city-1"])), 400); await expect(createBooking(ids.buyer, input(ids["swift-ev"], day(-1)))).rejects.toThrow();
  });
  it("lets the buyer cancel, then book again; others cannot cancel", async () => {
    const [b] = await listBookings(ids.buyer); await rejects(cancelBooking(ids.owner, b.id), 404); await cancelBooking(ids.buyer, b.id); await rejects(cancelBooking(ids.buyer, b.id), 404);
    await createBooking(ids.buyer, input(ids[b.slug === "city-1" ? "city-1" : "swift-1"], day(5)));
  });
});

describe("purchase requests", () => {
  it("creates one with history, and blocks duplicates", async () => {
    const r = await createPurchaseRequest(ids.buyer, { vehicleId: ids["city-1"], offeredPrice: 900000, note: "Cash buyer" }); expect(r.status).toBe("new"); expect(r.offeredPrice).toBe("900000.00");
    expect((await db.select().from(s.purchaseRequestHistory).where(eq(s.purchaseRequestHistory.requestId, r.id))).length).toBe(1);
    await rejects(createPurchaseRequest(ids.buyer, { vehicleId: ids["city-1"], note: undefined }), 409);
  });
  it("blocks own listing and unavailable cars", async () => { await rejects(createPurchaseRequest(ids.owner, { vehicleId: ids["city-1"], note: undefined }), 400); await rejects(createPurchaseRequest(ids.buyer, { vehicleId: "00000000-0000-4000-8000-000000000000", note: undefined }), 404); });
  it("cancels only your own open request, then allows a new one", async () => {
    const [r] = await listPurchaseRequests(ids.buyer); await rejects(cancelPurchaseRequest(ids.owner, r.id), 404); await cancelPurchaseRequest(ids.buyer, r.id);
    expect((await listPurchaseRequests(ids.buyer))[0].status).toBe("cancelled"); await createPurchaseRequest(ids.buyer, { vehicleId: ids["city-1"], note: undefined });
  });
});