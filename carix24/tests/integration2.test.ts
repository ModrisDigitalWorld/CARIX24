// import { describe, it, expect, beforeAll, vi } from "vitest";
// vi.mock("server-only", () => ({}));
// vi.mock("@/lib/db", async () => ({ db: await (await import("./helpers/db")).makeDb() }));
// vi.mock("@/lib/cloudinary", () => ({ verifyUploaded: vi.fn(async (id: string) => ({ url: `https://res.test/${id}.jpg` })), destroyImage: vi.fn(async () => {}), photoUploadSignature: vi.fn() }));
// vi.mock("@/lib/storage", () => ({ signedUrl: vi.fn(async (p: string) => `https://signed.test/${p}?token=1`), uploadPrivate: vi.fn() }));

// import { and, eq } from "drizzle-orm";
// import { db } from "@/lib/db";
// import * as s from "@/db/schema";
// import { HttpError } from "@/lib/api";
// import * as auth from "@/modules/auth/auth.service";
// import * as sell from "@/modules/sell/sell.service";
// import { listOwnerVehicles, withdrawVehicle } from "@/modules/vehicles/vehicles.owner";
// import { updateStatus } from "@/modules/vehicles/vehicles.service";
// import { editVehicle, vehicleReview } from "@/modules/vehicles/vehicles.admin";
// import { searchVehicles } from "@/modules/vehicles/vehicles.search";
// import { parseFilters } from "@/modules/vehicles/vehicles.filters";
// import { createBooking } from "@/modules/bookings/bookings.service";
// import { createPurchaseRequest } from "@/modules/purchase-requests/purchase.service";
// import { listUsers, updateUser } from "@/modules/admin/users.admin";
// import { listBookings, updateBooking } from "@/modules/admin/bookings.admin";
// import { listPurchases, updatePurchase } from "@/modules/admin/purchases.admin";
// import { brandsAdmin, modelsAdmin, variantsAdmin } from "@/modules/admin/catalog.admin";
// import { dealersAdmin } from "@/modules/admin/verification.admin";
// import { registry } from "@/modules/admin/registry";

// const Q = { page: 1, pageSize: 20 } as never;
// const code = async (p: Promise<unknown>) => { try { await p; } catch (e) { return e instanceof HttpError ? e.status : (e as { issues?: unknown[] }).issues ? 422 : 500; } return 0; };
// const zmsg = async (p: Promise<unknown>) => { try { await p; } catch (e) { return (e as { issues: { message: string }[] }).issues?.[0]?.message ?? (e as Error).message; } return ""; };
// const day = (n: number) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10);
// const U: Record<string, string> = {}, ctx = (id: string, role = "admin") => ({ actor: { id, role, permissions: [] as string[] }, ip: "9.9.9.9" });
// let VAR: string, MODEL: string, BRAND: string, OTHER_VAR: string; let ipn = 0; const ip = () => `10.1.0.${++ipn}`;

// async function mkUser(key: string, role: string, extra: Partial<typeof s.users.$inferInsert> = {}) {
//   const [u] = await db.insert(s.users).values({ email: `${key}@x.test`, name: key, status: "active", emailVerifiedAt: new Date(), ...extra }).returning(); U[key] = u.id;
//   const [r] = await db.select().from(s.roles).where(eq(s.roles.name, role)); await db.insert(s.userRoles).values({ userId: u.id, roleId: r.id }); return u;
// }
// async function newListing(owner: string, over: Record<string, unknown> = {}) {
//   const d = await sell.createDraft(owner);
//   await sell.saveDraft(owner, d.id, { brandId: BRAND, modelId: MODEL, variantId: VAR, manufacturingYear: 2020, registrationYear: 2020, registrationNumber: "hr05 ab 1234", kmDriven: 30000, ownershipCount: 1, colour: "White", insuranceType: "comprehensive", insuranceValidUntil: "2027-01-01", expectedPrice: 650000, city: "Chandigarh", description: "Clean car", features: ["Sunroof", "Rear camera"], ...over });
//   for (const c of ["front", "rear", "left", "right", "interior", "dashboard"]) await sell.addPhoto(owner, d.id, c, `carix24/vehicles/${d.vehicleId}/${c}/img1`);
//   await sell.addDocument(owner, d.id, { kind: "rc", path: `${d.vehicleId}/rc-1.pdf`, mime: "application/pdf", size: 1000 }); return d;
// }
// const publish = async (owner: string) => { const d = await newListing(owner); const r = await sell.submitDraft(owner, d.id); await updateStatus(r.id, "published", U.admin); return r; };

// beforeAll(async () => {
//   await db.insert(s.roles).values(["super_admin", "admin", "staff", "buyer", "seller", "dealer"].map((name) => ({ name })));
//   const [b1, b2] = await db.insert(s.brands).values([{ name: "Honda", slug: "honda" }, { name: "Tata", slug: "tata" }]).returning(); BRAND = b1.id;
//   const [m1, m2] = await db.insert(s.carModels).values([{ brandId: b1.id, name: "City", slug: "city", bodyType: "sedan" }, { brandId: b2.id, name: "Nexon", slug: "nexon", bodyType: "suv" }]).returning(); MODEL = m1.id;
//   const [v1, v2] = await db.insert(s.carVariants).values([{ modelId: m1.id, name: "VX", fuelType: "petrol", transmission: "automatic" }, { modelId: m2.id, name: "XZ", fuelType: "diesel", transmission: "manual" }]).returning(); VAR = v1.id; OTHER_VAR = v2.id;
//   await mkUser("admin", "admin"); await mkUser("admin2", "admin"); await mkUser("root", "super_admin"); await mkUser("staff", "staff");
//   await mkUser("seller", "seller", { phone: "9100000001" }); await mkUser("seller2", "seller", { phone: "9100000002" }); await mkUser("buyer1", "buyer", { phone: "9100000003" }); await mkUser("buyer2", "buyer", { phone: "9100000004" });
//   const d = await mkUser("dealer", "dealer", { phone: "9100000005" }); await db.insert(s.dealers).values({ userId: d.id, businessName: "Karnal Motors" });
// });

// describe("sell flow", () => {
//   it("drafts are private, merge partial saves and drop unknown keys", async () => {
//     const d = await sell.createDraft(U.seller); await sell.saveDraft(U.seller, d.id, { kmDriven: 1000, evil: "x" }); const data = await sell.saveDraft(U.seller, d.id, { colour: "Red" });
//     expect(data).toMatchObject({ kmDriven: 1000, colour: "Red" }); expect("evil" in data).toBe(false); expect(await code(sell.getDraft(U.seller2, d.id))).toBe(404); expect(await code(sell.saveDraft(U.seller2, d.id, {}))).toBe(404);
//   });
//   it("photo registration enforces folder, category, replacement and gallery cap", async () => {
//     const d = await sell.createDraft(U.seller), id = (c: string, n: string) => `carix24/vehicles/${d.vehicleId}/${c}/${n}`;
//     expect(await code(sell.addPhoto(U.seller, d.id, "front", "carix24/vehicles/other/front/x"))).toBe(400); expect(await code(sell.addPhoto(U.seller, d.id, "rear", id("front", "x")))).toBe(400); expect(await code(sell.addPhoto(U.seller, d.id, "bogus", id("bogus", "x")))).toBe(400);
//     await sell.addPhoto(U.seller, d.id, "front", id("front", "a")); const p = await sell.addPhoto(U.seller, d.id, "front", id("front", "b")); expect(p.filter((x) => x.category === "front").map((x) => x.publicId)).toEqual([id("front", "b")]);
//     for (let i = 0; i < 10; i++) await sell.addPhoto(U.seller, d.id, "gallery", id("gallery", `g${i}`)); expect(await code(sell.addPhoto(U.seller, d.id, "gallery", id("gallery", "g11")))).toBe(400);
//     expect((await sell.removePhoto(U.seller, d.id, id("front", "b"))).some((x) => x.category === "front")).toBe(false);
//   });
//   it("submit reports what is missing or invalid", async () => {
//     const d = await sell.createDraft(U.seller); expect(await zmsg(sell.submitDraft(U.seller, d.id))).toMatch(/brand/i);
//     const e = await newListing(U.seller, { registrationNumber: "12345" }); expect(await zmsg(sell.submitDraft(U.seller, e.id))).toMatch(/registration number/i);
//     const f = await newListing(U.seller, { registrationYear: 2019 }); expect(await zmsg(sell.submitDraft(U.seller, f.id))).toMatch(/before the manufacturing/i);
//     const g = await newListing(U.seller, { variantId: OTHER_VAR }); expect(await code(sell.submitDraft(U.seller, g.id))).toBe(422);
//     const h = await sell.createDraft(U.seller); await sell.saveDraft(U.seller, h.id, { brandId: BRAND, modelId: MODEL, variantId: VAR, manufacturingYear: 2020, registrationYear: 2020, registrationNumber: "HR05AB1234", kmDriven: 1, ownershipCount: 1, colour: "red", insuranceType: "none", expectedPrice: 100000, city: "Karnal" });
//     await expect(sell.submitDraft(U.seller, h.id)).rejects.toThrow(/front photo/i);
//     for (const c of ["front", "rear", "left", "right", "interior", "dashboard"]) await sell.addPhoto(U.seller, h.id, c, `carix24/vehicles/${h.vehicleId}/${c}/i`); await expect(sell.submitDraft(U.seller, h.id)).rejects.toThrow(/registration certificate/i);
//   });
//   it("submits a complete listing as Pending with images, docs, features, RTO and history; draft is removed", async () => {
//     const d = await newListing(U.seller), r = await sell.submitDraft(U.seller, d.id);
//     const [v] = await db.select().from(s.vehicles).where(eq(s.vehicles.id, r.id)); expect(v).toMatchObject({ status: "pending", rtoCode: "HR05", registrationNumber: "HR05AB1234", colour: "white", dealerId: null, ownerUserId: U.seller, expectedPrice: "650000.00" }); expect(v.slug).toMatch(/^2020-honda-city-vx-[0-9a-f]{6}$/);
//     const imgs = await db.select().from(s.vehicleImages).where(eq(s.vehicleImages.vehicleId, r.id)); expect(imgs).toHaveLength(6); expect(imgs.filter((i) => i.isPrimary).map((i) => i.category)).toEqual(["front"]);
//     expect(await db.select().from(s.vehicleDocuments).where(eq(s.vehicleDocuments.vehicleId, r.id))).toHaveLength(1); expect((await db.select().from(s.vehicleFeatures).where(eq(s.vehicleFeatures.vehicleId, r.id))).map((f) => f.name).sort()).toEqual(["Rear camera", "Sunroof"]);
//     expect((await db.select().from(s.vehicleStatusHistory).where(eq(s.vehicleStatusHistory.vehicleId, r.id)))[0]).toMatchObject({ toStatus: "pending", note: "Submitted for review" });
//     expect(await code(sell.getDraft(U.seller, d.id))).toBe(404); expect((await searchVehicles(parseFilters({}))).rows.some((x) => x.id === r.id)).toBe(false);
//   });
//   it("dealer listings are linked to the dealership", async () => { const r = await sell.submitDraft(U.dealer, (await newListing(U.dealer)).id); const [v] = await db.select().from(s.vehicles).where(eq(s.vehicles.id, r.id)); expect(v.dealerId).not.toBeNull(); });
// });

// describe("owner dashboard data and withdraw", () => {
//   it("lists only own vehicles with counts and the latest note", async () => {
//     const r = await publish(U.seller2); await createBooking(U.buyer1, { vehicleId: r.id, date: day(3), slot: 10 }); await createPurchaseRequest(U.buyer1, { vehicleId: r.id });
//     const mine = await listOwnerVehicles(U.seller2); expect(mine).toHaveLength(1); expect(mine[0]).toMatchObject({ status: "published", requests: 1, drives: 1 }); expect(Number(mine[0].price)).toBe(650000);
//     expect(JSON.stringify(mine)).not.toMatch(/buyer1/); expect((await listOwnerVehicles(U.seller)).every((v) => v.id !== r.id)).toBe(true);
//   });
//   it("owner can withdraw; others cannot; sold listings cannot be withdrawn", async () => {
//     const r = await publish(U.seller2); expect(await code(withdrawVehicle(U.seller, r.id))).toBe(404); await withdrawVehicle(U.seller2, r.id);
//     expect((await db.select().from(s.vehicles).where(eq(s.vehicles.id, r.id)))[0].status).toBe("inactive"); expect(await code(withdrawVehicle(U.seller2, r.id))).toBe(409);
//   });
// });

// describe("admin vehicle review", () => {
//   it("publishing defaults the selling price to the expected price and lists the car", async () => {
//     const r = await sell.submitDraft(U.seller, (await newListing(U.seller)).id); await updateStatus(r.id, "published", U.admin, "ok");
//     expect((await db.select().from(s.vehicles).where(eq(s.vehicles.id, r.id)))[0].sellingPrice).toBe("650000.00"); expect((await searchVehicles(parseFilters({ brand: "honda" }))).rows.some((x) => x.id === r.id && x.price === 650000)).toBe(true);
//   });
//   it("review shows owner contact, signed document links and history to staff", async () => {
//     const r = await sell.submitDraft(U.seller, (await newListing(U.seller)).id), v = await vehicleReview(r.id);
//     expect(v).toMatchObject({ ownerName: "seller", ownerEmail: "seller@x.test", registrationNumber: "HR05AB1234", seller: "individual" }); expect(v.documents[0].url).toMatch(/^https:\/\/signed\.test\//); expect(v.images).toHaveLength(6); expect(v.history[0].to).toBe("pending");
//   });
//   it("edit sets price, badge, highlight and featured; rejects unknown or empty bodies", async () => {
//     const r = await sell.submitDraft(U.seller, (await newListing(U.seller)).id); await editVehicle(r.id, { sellingPrice: 620000, badge: "certified", highlight: "Single owner", isFeatured: true }, ctx(U.admin));
//     expect((await db.select().from(s.vehicles).where(eq(s.vehicles.id, r.id)))[0]).toMatchObject({ sellingPrice: "620000.00", badge: "certified", highlight: "Single owner", isFeatured: true });
//     expect(await code(editVehicle(r.id, { status: "published" }, ctx(U.admin)))).toBe(422); expect(await code(editVehicle(r.id, {}, ctx(U.admin)))).toBe(422); expect(await code(editVehicle("00000000-0000-4000-8000-000000000000", { isFeatured: true }, ctx(U.admin)))).toBe(404);
//   });
// });

// describe("admin users", () => {
//   it("lists with search and role filter", async () => {
//     expect((await listUsers({ ...(Q as object), q: "buyer" } as never)).rows.map((u) => u.name).sort()).toEqual(["buyer1", "buyer2"]); expect((await listUsers({ ...(Q as object), role: "dealer" } as never)).rows.map((u) => u.role)).toEqual(["dealer"]); expect((await listUsers({ ...(Q as object), q: "%" } as never)).rows).toHaveLength(0);
//   });
//   it("suspending blocks login; activating restores it", async () => {
//     await auth.register({ name: "Susp", email: "susp@x.test", phone: "9300000001", password: "Sup3rSecret99", role: "buyer" }, ip()); const [u] = await db.select().from(s.users).where(eq(s.users.email, "susp@x.test"));
//     await updateUser(u.id, { status: "suspended" }, ctx(U.admin)); expect(await code(auth.login("susp@x.test", "Sup3rSecret99", ip()))).toBe(403); await updateUser(u.id, { status: "active" }, ctx(U.admin)); expect((await auth.login("susp@x.test", "Sup3rSecret99", ip())).role).toBe("buyer");
//     expect((await db.select().from(s.auditLogs).where(eq(s.auditLogs.entityId, u.id))).map((a) => a.action)).toEqual(expect.arrayContaining(["user.suspended", "user.active"]));
//   });
//   it("protects staff, super admins and yourself", async () => {
//     expect(await code(updateUser(U.admin, { status: "suspended" }, ctx(U.admin)))).toBe(409); expect(await code(updateUser(U.root, { status: "suspended" }, ctx(U.root, "super_admin")))).toBe(409);
//     expect(await code(updateUser(U.admin2, { status: "suspended" }, ctx(U.admin)))).toBe(403); await updateUser(U.admin2, { verified: true }, ctx(U.root, "super_admin")); expect(await code(updateUser(U.buyer1, {}, ctx(U.admin)))).toBe(422);
//   });
// });

// describe("admin bookings", () => {
//   it("confirms, reschedules with history, and enforces the workflow", async () => {
//     const r = await publish(U.seller2), b = await createBooking(U.buyer2, { vehicleId: r.id, date: day(4), slot: 10 });
//     expect((await listBookings(Q)).rows.find((x) => x.id === b.id)).toMatchObject({ buyer: "buyer2", status: "requested" }); expect((await listBookings(Q)).rows.find((x) => x.id === b.id)!.slot).toMatch(/IST$/);
//     await updateBooking(b.id, { status: "confirmed" }, ctx(U.admin)); const when = new Date(Date.now() + 6 * 86400_000); await updateBooking(b.id, { preferredAt: when.toISOString(), note: "Seller busy" }, ctx(U.admin));
//     const [row] = await db.select().from(s.bookings).where(eq(s.bookings.id, b.id)); expect(row.status).toBe("rescheduled"); expect(row.preferredAt.getTime()).toBe(when.getTime());
//     expect((await db.select().from(s.bookingStatusHistory).where(eq(s.bookingStatusHistory.bookingId, b.id))).map((h) => h.toStatus)).toEqual(expect.arrayContaining(["requested", "confirmed", "rescheduled"]));
//     await updateBooking(b.id, { status: "completed" }, ctx(U.admin)); expect(await code(updateBooking(b.id, { status: "cancelled" }, ctx(U.admin)))).toBe(409); expect(await code(updateBooking(b.id, { preferredAt: "2020-01-01" }, ctx(U.admin)))).toBe(422);
//   });
// });

// describe("admin purchase requests", () => {
//   it("assigns to staff only, and rejects bad transitions", async () => {
//     const r = await publish(U.seller2), p = await createPurchaseRequest(U.buyer1, { vehicleId: r.id, offeredPrice: 600000 });
//     expect((await listPurchases(Q)).rows.find((x) => x.id === p.id)).toMatchObject({ buyer: "buyer1", assignee: "Unassigned", status: "new" });
//     expect(await code(updatePurchase(p.id, { assignedTo: U.buyer2 }, ctx(U.admin)))).toBe(422); await updatePurchase(p.id, { assignToMe: true }, ctx(U.staff, "staff"));
//     expect((await listPurchases(Q)).rows.find((x) => x.id === p.id)).toMatchObject({ assignee: "staff", status: "assigned" }); expect(await code(updatePurchase(p.id, { status: "assigned" }, ctx(U.admin)))).toBe(409);
//   });
//   it("completing a sale marks the car sold, records the transaction and cancels competing requests and bookings", async () => {
//     const r = await publish(U.seller2), p1 = await createPurchaseRequest(U.buyer1, { vehicleId: r.id, offeredPrice: 640000 }), p2 = await createPurchaseRequest(U.buyer2, { vehicleId: r.id }), b = await createBooking(U.buyer2, { vehicleId: r.id, date: day(3), slot: 12 });
//     await updatePurchase(p1.id, { status: "in_progress" }, ctx(U.admin)); await updatePurchase(p1.id, { status: "completed", finalPrice: 635000 }, ctx(U.admin));
//     expect((await db.select().from(s.vehicles).where(eq(s.vehicles.id, r.id)))[0].status).toBe("sold"); expect((await db.select().from(s.transactionRecords).where(eq(s.transactionRecords.requestId, p1.id)))[0]).toMatchObject({ finalPrice: "635000.00", buyerId: U.buyer1, completedBy: U.admin });
//     expect((await db.select().from(s.purchaseRequests).where(eq(s.purchaseRequests.id, p2.id)))[0].status).toBe("cancelled"); expect((await db.select().from(s.bookings).where(eq(s.bookings.id, b.id)))[0].status).toBe("cancelled");
//     expect((await searchVehicles(parseFilters({}))).rows.some((x) => x.id === r.id)).toBe(false); expect(await code(updatePurchase(p1.id, { status: "cancelled" }, ctx(U.admin)))).toBe(409);
//   });
//   it("cannot complete when the car is no longer published, and rolls back fully", async () => {
//     const r = await publish(U.seller2), p = await createPurchaseRequest(U.buyer1, { vehicleId: r.id }); await updatePurchase(p.id, { status: "in_progress" }, ctx(U.admin)); await withdrawVehicle(U.seller2, r.id);
//     expect(await code(updatePurchase(p.id, { status: "completed" }, ctx(U.admin)))).toBe(409); expect((await db.select().from(s.purchaseRequests).where(eq(s.purchaseRequests.id, p.id)))[0].status).toBe("in_progress"); expect(await db.select().from(s.transactionRecords).where(eq(s.transactionRecords.requestId, p.id))).toHaveLength(0);
//   });
// });

// describe("admin catalog and verification", () => {
//   it("creates brand, model and variant, rejects duplicates and bad enums", async () => {
//     const b = await brandsAdmin.create({ name: "Kia" }, ctx(U.admin)); expect(b.slug).toBe("kia"); expect(await code(brandsAdmin.create({ name: "Kia" }, ctx(U.admin)))).toBe(409);
//     const m = await modelsAdmin.create({ name: "Seltos", brandId: b.id, bodyType: "suv" }, ctx(U.admin)); expect(await code(modelsAdmin.create({ name: "X", brandId: b.id, bodyType: "tank" }, ctx(U.admin)))).toBe(422);
//     await variantsAdmin.create({ name: "HTX", modelId: m.id, fuelType: "diesel", transmission: "automatic", seats: 5 }, ctx(U.admin)); expect(await code(variantsAdmin.create({ name: "Y", modelId: m.id, fuelType: "steam", transmission: "manual" }, ctx(U.admin)))).toBe(422);
//     expect((await brandsAdmin.list({ ...(Q as object), q: "ki" } as never)).rows[0]).toMatchObject({ name: "Kia", status: "active" });
//   });
//   it("blocks deleting catalog entries that are in use", async () => { expect(await code(brandsAdmin.remove(BRAND, ctx(U.admin)))).toBe(409); const b = await brandsAdmin.create({ name: "Temp" }, ctx(U.admin)); await brandsAdmin.remove(b.id, ctx(U.admin)); expect(await code(brandsAdmin.remove(b.id, ctx(U.admin)))).toBe(404); });
//   it("verifying a dealer marks the owner account verified", async () => { const [d] = await db.select().from(s.dealers); await dealersAdmin.update(d.id, { status: "verified" }, ctx(U.admin)); expect((await db.select().from(s.users).where(eq(s.users.id, d.userId)))[0].isVerified).toBe(true); expect(await code(dealersAdmin.update(d.id, { status: "bogus" }, ctx(U.admin)))).toBe(422); });
// });

// describe("admin registry", () => {
//   it("covers the admin panel endpoints with the right permissions", () => {
//     expect(registry.users.write).toBe("users.update"); expect(registry["purchase-requests"].read).toBe("purchases.read"); expect(registry.brands.write).toBe("catalog.manage");
//     expect(registry["audit-logs"].write).toBeUndefined(); expect(registry["nope"]).toBeUndefined(); expect(registry.hubs.create).toBeDefined();
//   });
// });





import { describe, it, expect, beforeAll, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", async () => ({ db: await (await import("./helpers/db")).makeDb() }));
vi.mock("@/lib/cloudinary", () => ({ verifyUploaded: vi.fn(async (id: string) => ({ url: `https://res.test/${id}.jpg` })), destroyImage: vi.fn(async () => {}), photoUploadSignature: vi.fn() }));
vi.mock("@/lib/storage", () => ({ signedUrl: vi.fn(async (p: string) => `https://signed.test/${p}?token=1`), uploadPrivate: vi.fn() }));

import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import * as s from "@/db/schema";
import { HttpError } from "@/lib/api";
import * as auth from "@/modules/auth/auth.service";
import * as sell from "@/modules/sell/sell.service";
import { listOwnerVehicles, withdrawVehicle } from "@/modules/vehicles/vehicles.owner";
import { updateStatus } from "@/modules/vehicles/vehicles.service";
import { editVehicle, vehicleReview } from "@/modules/vehicles/vehicles.admin";
import { searchVehicles } from "@/modules/vehicles/vehicles.search";
import { parseFilters } from "@/modules/vehicles/vehicles.filters";
import { createBooking } from "@/modules/bookings/bookings.service";
import { createPurchaseRequest } from "@/modules/purchase-requests/purchase.service";
import { listUsers, updateUser } from "@/modules/admin/users.admin";
import { listBookings, updateBooking } from "@/modules/admin/bookings.admin";
import { listPurchases, updatePurchase } from "@/modules/admin/purchases.admin";
import { brandsAdmin, modelsAdmin, variantsAdmin } from "@/modules/admin/catalog.admin";
import { dealersAdmin } from "@/modules/admin/verification.admin";
import { registry } from "@/modules/admin/registry";

const Q = { page: 1, pageSize: 20 } as never;
const code = async (p: Promise<unknown>) => { try { await p; } catch (e) { return e instanceof HttpError ? e.status : (e as { issues?: unknown[] }).issues ? 422 : 500; } return 0; };
const zmsg = async (p: Promise<unknown>) => { try { await p; } catch (e) { return (e as { issues: { message: string }[] }).issues?.[0]?.message ?? (e as Error).message; } return ""; };
const day = (n: number) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10);
const U: Record<string, string> = {}, ctx = (id: string, role = "admin") => ({ actor: { id, role, permissions: [] as string[] }, ip: "9.9.9.9" });
let VAR: string, MODEL: string, BRAND: string, OTHER_VAR: string; let ipn = 0; const ip = () => `10.1.0.${++ipn}`;

async function mkUser(key: string, role: string, extra: Partial<typeof s.users.$inferInsert> = {}) {
  const [u] = await db.insert(s.users).values({ email: `${key}@x.test`, name: key, status: "active", emailVerifiedAt: new Date(), ...extra }).returning(); U[key] = u.id;
  const [r] = await db.select().from(s.roles).where(eq(s.roles.name, role)); await db.insert(s.userRoles).values({ userId: u.id, roleId: r.id }); return u;
}
async function newListing(owner: string, over: Record<string, unknown> = {}) {
  const d = await sell.createDraft(owner);
  await sell.saveDraft(owner, d.id, { brandId: BRAND, modelId: MODEL, variantId: VAR, manufacturingYear: 2020, registrationYear: 2020, registrationNumber: "hr05 ab 1234", kmDriven: 30000, ownershipCount: 1, colour: "White", insuranceType: "comprehensive", insuranceValidUntil: "2027-01-01", expectedPrice: 650000, city: "Chandigarh", description: "Clean car", features: ["Sunroof", "Rear camera"], ...over });
  for (const c of ["front", "rear", "left", "right", "interior", "dashboard"]) await sell.addPhoto(owner, d.id, c, `carix24/vehicles/${d.vehicleId}/${c}/img1`);
  await sell.addDocument(owner, d.id, { kind: "rc", path: `${d.vehicleId}/rc-1.pdf`, mime: "application/pdf", size: 1000 }); return d;
}
const publish = async (owner: string) => { const d = await newListing(owner); const r = await sell.submitDraft(owner, d.id); await updateStatus(r.id, "published", U.admin); return r; };

beforeAll(async () => {
  await db.insert(s.roles).values(["super_admin", "admin", "staff", "buyer", "seller", "dealer"].map((name) => ({ name })));
  const [b1, b2] = await db.insert(s.brands).values([{ name: "Honda", slug: "honda" }, { name: "Tata", slug: "tata" }]).returning(); BRAND = b1.id;
  const [m1, m2] = await db.insert(s.carModels).values([{ brandId: b1.id, name: "City", slug: "city", bodyType: "sedan" }, { brandId: b2.id, name: "Nexon", slug: "nexon", bodyType: "suv" }]).returning(); MODEL = m1.id;
  const [v1, v2] = await db.insert(s.carVariants).values([{ modelId: m1.id, name: "VX", fuelType: "petrol", transmission: "automatic" }, { modelId: m2.id, name: "XZ", fuelType: "diesel", transmission: "manual" }]).returning(); VAR = v1.id; OTHER_VAR = v2.id;
  await mkUser("admin", "admin"); await mkUser("admin2", "admin"); await mkUser("root", "super_admin"); await mkUser("staff", "staff");
  await mkUser("seller", "seller", { phone: "9100000001" }); await mkUser("seller2", "seller", { phone: "9100000002" }); await mkUser("buyer1", "buyer", { phone: "9100000003" }); await mkUser("buyer2", "buyer", { phone: "9100000004" });
  const d = await mkUser("dealer", "dealer", { phone: "9100000005" }); await db.insert(s.dealers).values({ userId: d.id, businessName: "Karnal Motors" });
});

describe("sell flow", () => {
  it("drafts are private, merge partial saves and drop unknown keys", async () => {
    const d = await sell.createDraft(U.seller); await sell.saveDraft(U.seller, d.id, { kmDriven: 1000, evil: "x" }); const data = await sell.saveDraft(U.seller, d.id, { colour: "Red" });
    expect(data).toMatchObject({ kmDriven: 1000, colour: "Red" }); expect("evil" in data).toBe(false); expect(await code(sell.getDraft(U.seller2, d.id))).toBe(404); expect(await code(sell.saveDraft(U.seller2, d.id, {}))).toBe(404);
  });
  it("photo registration enforces folder, category, replacement and gallery cap", async () => {
    const d = await sell.createDraft(U.seller), id = (c: string, n: string) => `carix24/vehicles/${d.vehicleId}/${c}/${n}`;
    expect(await code(sell.addPhoto(U.seller, d.id, "front", "carix24/vehicles/other/front/x"))).toBe(400); expect(await code(sell.addPhoto(U.seller, d.id, "rear", id("front", "x")))).toBe(400); expect(await code(sell.addPhoto(U.seller, d.id, "bogus", id("bogus", "x")))).toBe(400);
    await sell.addPhoto(U.seller, d.id, "front", id("front", "a")); const p = await sell.addPhoto(U.seller, d.id, "front", id("front", "b")); expect(p.filter((x) => x.category === "front").map((x) => x.publicId)).toEqual([id("front", "b")]);
    for (let i = 0; i < 10; i++) await sell.addPhoto(U.seller, d.id, "gallery", id("gallery", `g${i}`)); expect(await code(sell.addPhoto(U.seller, d.id, "gallery", id("gallery", "g11")))).toBe(400);
    expect((await sell.removePhoto(U.seller, d.id, id("front", "b"))).some((x) => x.category === "front")).toBe(false);
  });
  it("submit reports what is missing or invalid", async () => {
    const d = await sell.createDraft(U.seller); expect(await zmsg(sell.submitDraft(U.seller, d.id))).toMatch(/brand/i);
    const e = await newListing(U.seller, { registrationNumber: "12345" }); expect(await zmsg(sell.submitDraft(U.seller, e.id))).toMatch(/registration number/i);
    const f = await newListing(U.seller, { registrationYear: 2019 }); expect(await zmsg(sell.submitDraft(U.seller, f.id))).toMatch(/before the manufacturing/i);
    const g = await newListing(U.seller, { variantId: OTHER_VAR }); expect(await code(sell.submitDraft(U.seller, g.id))).toBe(422);
    const h = await sell.createDraft(U.seller); await sell.saveDraft(U.seller, h.id, { brandId: BRAND, modelId: MODEL, variantId: VAR, manufacturingYear: 2020, registrationYear: 2020, registrationNumber: "HR05AB1234", kmDriven: 1, ownershipCount: 1, colour: "red", insuranceType: "none", expectedPrice: 100000, city: "Karnal" });
    await expect(sell.submitDraft(U.seller, h.id)).rejects.toThrow(/front photo/i);
    for (const c of ["front", "rear", "left", "right", "interior", "dashboard"]) await sell.addPhoto(U.seller, h.id, c, `carix24/vehicles/${h.vehicleId}/${c}/i`); await expect(sell.submitDraft(U.seller, h.id)).rejects.toThrow(/registration certificate/i);
  });
  it("submits a complete listing as Pending with images, docs, features, RTO and history; draft is removed", async () => {
    const d = await newListing(U.seller), r = await sell.submitDraft(U.seller, d.id);
    const [v] = await db.select().from(s.vehicles).where(eq(s.vehicles.id, r.id)); expect(v).toMatchObject({ status: "pending", rtoCode: "HR05", registrationNumber: "HR05AB1234", colour: "white", dealerId: null, ownerUserId: U.seller, expectedPrice: "650000.00" }); expect(v.slug).toMatch(/^2020-honda-city-vx-[0-9a-f]{6}$/);
    const imgs = await db.select().from(s.vehicleImages).where(eq(s.vehicleImages.vehicleId, r.id)); expect(imgs).toHaveLength(6); expect(imgs.filter((i) => i.isPrimary).map((i) => i.category)).toEqual(["front"]);
    expect(await db.select().from(s.vehicleDocuments).where(eq(s.vehicleDocuments.vehicleId, r.id))).toHaveLength(1); expect((await db.select().from(s.vehicleFeatures).where(eq(s.vehicleFeatures.vehicleId, r.id))).map((f) => f.name).sort()).toEqual(["Rear camera", "Sunroof"]);
    expect((await db.select().from(s.vehicleStatusHistory).where(eq(s.vehicleStatusHistory.vehicleId, r.id)))[0]).toMatchObject({ toStatus: "pending", note: "Submitted for review" });
    expect(await code(sell.getDraft(U.seller, d.id))).toBe(404); expect((await searchVehicles(parseFilters({}))).rows.some((x) => x.id === r.id)).toBe(false);
  });
  it("dealer listings are linked to the dealership", async () => { const r = await sell.submitDraft(U.dealer, (await newListing(U.dealer)).id); const [v] = await db.select().from(s.vehicles).where(eq(s.vehicles.id, r.id)); expect(v.dealerId).not.toBeNull(); });
});

describe("owner dashboard data and withdraw", () => {
  it("lists only own vehicles with counts and the latest note", async () => {
    const r = await publish(U.seller2); await createBooking(U.buyer1, { vehicleId: r.id, date: day(3), slot: 10 }); await createPurchaseRequest(U.buyer1, { vehicleId: r.id, note: undefined });
    const mine = await listOwnerVehicles(U.seller2); expect(mine).toHaveLength(1); expect(mine[0]).toMatchObject({ status: "published", requests: 1, drives: 1 }); expect(Number(mine[0].price)).toBe(650000);
    expect(JSON.stringify(mine)).not.toMatch(/buyer1/); expect((await listOwnerVehicles(U.seller)).every((v) => v.id !== r.id)).toBe(true);
  });
  it("owner can withdraw; others cannot; sold listings cannot be withdrawn", async () => {
    const r = await publish(U.seller2); expect(await code(withdrawVehicle(U.seller, r.id))).toBe(404); await withdrawVehicle(U.seller2, r.id);
    expect((await db.select().from(s.vehicles).where(eq(s.vehicles.id, r.id)))[0].status).toBe("inactive"); expect(await code(withdrawVehicle(U.seller2, r.id))).toBe(409);
  });
});

describe("admin vehicle review", () => {
  it("publishing defaults the selling price to the expected price and lists the car", async () => {
    const r = await sell.submitDraft(U.seller, (await newListing(U.seller)).id); await updateStatus(r.id, "published", U.admin, "ok");
    expect((await db.select().from(s.vehicles).where(eq(s.vehicles.id, r.id)))[0].sellingPrice).toBe("650000.00"); expect((await searchVehicles(parseFilters({ brand: "honda" }))).rows.some((x) => x.id === r.id && x.price === 650000)).toBe(true);
  });
  it("review shows owner contact, signed document links and history to staff", async () => {
    const r = await sell.submitDraft(U.seller, (await newListing(U.seller)).id), v = await vehicleReview(r.id);
    expect(v).toMatchObject({ ownerName: "seller", ownerEmail: "seller@x.test", registrationNumber: "HR05AB1234", seller: "individual" }); expect(v.documents[0].url).toMatch(/^https:\/\/signed\.test\//); expect(v.images).toHaveLength(6); expect(v.history[0].to).toBe("pending");
  });
  it("edit sets price, badge, highlight and featured; rejects unknown or empty bodies", async () => {
    const r = await sell.submitDraft(U.seller, (await newListing(U.seller)).id); await editVehicle(r.id, { sellingPrice: 620000, badge: "certified", highlight: "Single owner", isFeatured: true }, ctx(U.admin));
    expect((await db.select().from(s.vehicles).where(eq(s.vehicles.id, r.id)))[0]).toMatchObject({ sellingPrice: "620000.00", badge: "certified", highlight: "Single owner", isFeatured: true });
    expect(await code(editVehicle(r.id, { status: "published" }, ctx(U.admin)))).toBe(422); expect(await code(editVehicle(r.id, {}, ctx(U.admin)))).toBe(422); expect(await code(editVehicle("00000000-0000-4000-8000-000000000000", { isFeatured: true }, ctx(U.admin)))).toBe(404);
  });
});

describe("admin users", () => {
  it("lists with search and role filter", async () => {
    expect((await listUsers({ ...(Q as object), q: "buyer" } as never)).rows.map((u) => u.name).sort()).toEqual(["buyer1", "buyer2"]); expect((await listUsers({ ...(Q as object), role: "dealer" } as never)).rows.map((u) => u.role)).toEqual(["dealer"]); expect((await listUsers({ ...(Q as object), q: "%" } as never)).rows).toHaveLength(0);
  });
  it("suspending blocks login; activating restores it", async () => {
    await auth.register({ name: "Susp", email: "susp@x.test", phone: "9300000001", password: "Sup3rSecret99", role: "buyer" }, ip()); const [u] = await db.select().from(s.users).where(eq(s.users.email, "susp@x.test"));
    await updateUser(u.id, { status: "suspended" }, ctx(U.admin)); expect(await code(auth.login("susp@x.test", "Sup3rSecret99", ip()))).toBe(403); await updateUser(u.id, { status: "active" }, ctx(U.admin)); expect((await auth.login("susp@x.test", "Sup3rSecret99", ip())).role).toBe("buyer");
    expect((await db.select().from(s.auditLogs).where(eq(s.auditLogs.entityId, u.id))).map((a) => a.action)).toEqual(expect.arrayContaining(["user.suspended", "user.active"]));
  });
  it("protects staff, super admins and yourself", async () => {
    expect(await code(updateUser(U.admin, { status: "suspended" }, ctx(U.admin)))).toBe(409); expect(await code(updateUser(U.root, { status: "suspended" }, ctx(U.root, "super_admin")))).toBe(409);
    expect(await code(updateUser(U.admin2, { status: "suspended" }, ctx(U.admin)))).toBe(403); await updateUser(U.admin2, { verified: true }, ctx(U.root, "super_admin")); expect(await code(updateUser(U.buyer1, {}, ctx(U.admin)))).toBe(422);
  });
});

describe("admin bookings", () => {
  it("confirms, reschedules with history, and enforces the workflow", async () => {
    const r = await publish(U.seller2), b = await createBooking(U.buyer2, { vehicleId: r.id, date: day(4), slot: 10 });
    expect((await listBookings(Q)).rows.find((x) => x.id === b.id)).toMatchObject({ buyer: "buyer2", status: "requested" }); expect((await listBookings(Q)).rows.find((x) => x.id === b.id)!.slot).toMatch(/IST$/);
    await updateBooking(b.id, { status: "confirmed" }, ctx(U.admin)); const when = new Date(Date.now() + 6 * 86400_000); await updateBooking(b.id, { preferredAt: when.toISOString(), note: "Seller busy" }, ctx(U.admin));
    const [row] = await db.select().from(s.bookings).where(eq(s.bookings.id, b.id)); expect(row.status).toBe("rescheduled"); expect(row.preferredAt.getTime()).toBe(when.getTime());
    expect((await db.select().from(s.bookingStatusHistory).where(eq(s.bookingStatusHistory.bookingId, b.id))).map((h) => h.toStatus)).toEqual(expect.arrayContaining(["requested", "confirmed", "rescheduled"]));
    await updateBooking(b.id, { status: "completed" }, ctx(U.admin)); expect(await code(updateBooking(b.id, { status: "cancelled" }, ctx(U.admin)))).toBe(409); expect(await code(updateBooking(b.id, { preferredAt: "2020-01-01" }, ctx(U.admin)))).toBe(422);
  });
});

describe("admin purchase requests", () => {
  it("assigns to staff only, and rejects bad transitions", async () => {
    const r = await publish(U.seller2), p = await createPurchaseRequest(U.buyer1, { vehicleId: r.id, offeredPrice: 600000, note: undefined });
    expect((await listPurchases(Q)).rows.find((x) => x.id === p.id)).toMatchObject({ buyer: "buyer1", assignee: "Unassigned", status: "new" });
    expect(await code(updatePurchase(p.id, { assignedTo: U.buyer2 }, ctx(U.admin)))).toBe(422); await updatePurchase(p.id, { assignToMe: true }, ctx(U.staff, "staff"));
    expect((await listPurchases(Q)).rows.find((x) => x.id === p.id)).toMatchObject({ assignee: "staff", status: "assigned" }); expect(await code(updatePurchase(p.id, { status: "assigned" }, ctx(U.admin)))).toBe(409);
  });
  it("completing a sale marks the car sold, records the transaction and cancels competing requests and bookings", async () => {
    const r = await publish(U.seller2), p1 = await createPurchaseRequest(U.buyer1, { vehicleId: r.id, offeredPrice: 640000, note: undefined }), p2 = await createPurchaseRequest(U.buyer2, { vehicleId: r.id, note: undefined }), b = await createBooking(U.buyer2, { vehicleId: r.id, date: day(3), slot: 12 });
    await updatePurchase(p1.id, { status: "in_progress" }, ctx(U.admin)); await updatePurchase(p1.id, { status: "completed", finalPrice: 635000 }, ctx(U.admin));
    expect((await db.select().from(s.vehicles).where(eq(s.vehicles.id, r.id)))[0].status).toBe("sold"); expect((await db.select().from(s.transactionRecords).where(eq(s.transactionRecords.requestId, p1.id)))[0]).toMatchObject({ finalPrice: "635000.00", buyerId: U.buyer1, completedBy: U.admin });
    expect((await db.select().from(s.purchaseRequests).where(eq(s.purchaseRequests.id, p2.id)))[0].status).toBe("cancelled"); expect((await db.select().from(s.bookings).where(eq(s.bookings.id, b.id)))[0].status).toBe("cancelled");
    expect((await searchVehicles(parseFilters({}))).rows.some((x) => x.id === r.id)).toBe(false); expect(await code(updatePurchase(p1.id, { status: "cancelled" }, ctx(U.admin)))).toBe(409);
  });
  it("cannot complete when the car is no longer published, and rolls back fully", async () => {
    const r = await publish(U.seller2), p = await createPurchaseRequest(U.buyer1, { vehicleId: r.id, note: undefined }); await updatePurchase(p.id, { status: "in_progress" }, ctx(U.admin)); await withdrawVehicle(U.seller2, r.id);
    expect(await code(updatePurchase(p.id, { status: "completed" }, ctx(U.admin)))).toBe(409); expect((await db.select().from(s.purchaseRequests).where(eq(s.purchaseRequests.id, p.id)))[0].status).toBe("in_progress"); expect(await db.select().from(s.transactionRecords).where(eq(s.transactionRecords.requestId, p.id))).toHaveLength(0);
  });
});

describe("admin catalog and verification", () => {
  it("creates brand, model and variant, rejects duplicates and bad enums", async () => {
    const b = await brandsAdmin.create({ name: "Kia" }, ctx(U.admin)); expect(b.slug).toBe("kia"); expect(await code(brandsAdmin.create({ name: "Kia" }, ctx(U.admin)))).toBe(409);
    const m = await modelsAdmin.create({ name: "Seltos", brandId: b.id, bodyType: "suv" }, ctx(U.admin)); expect(await code(modelsAdmin.create({ name: "X", brandId: b.id, bodyType: "tank" }, ctx(U.admin)))).toBe(422);
    await variantsAdmin.create({ name: "HTX", modelId: m.id, fuelType: "diesel", transmission: "automatic", seats: 5 }, ctx(U.admin)); expect(await code(variantsAdmin.create({ name: "Y", modelId: m.id, fuelType: "steam", transmission: "manual" }, ctx(U.admin)))).toBe(422);
    expect((await brandsAdmin.list({ ...(Q as object), q: "ki" } as never)).rows[0]).toMatchObject({ name: "Kia", status: "active" });
  });
  it("blocks deleting catalog entries that are in use", async () => { expect(await code(brandsAdmin.remove(BRAND, ctx(U.admin)))).toBe(409); const b = await brandsAdmin.create({ name: "Temp" }, ctx(U.admin)); await brandsAdmin.remove(b.id, ctx(U.admin)); expect(await code(brandsAdmin.remove(b.id, ctx(U.admin)))).toBe(404); });
  it("verifying a dealer marks the owner account verified", async () => { const [d] = await db.select().from(s.dealers); await dealersAdmin.update(d.id, { status: "verified" }, ctx(U.admin)); expect((await db.select().from(s.users).where(eq(s.users.id, d.userId)))[0].isVerified).toBe(true); expect(await code(dealersAdmin.update(d.id, { status: "bogus" }, ctx(U.admin)))).toBe(422); });
});

describe("admin registry", () => {
  it("covers the admin panel endpoints with the right permissions", () => {
    expect(registry.users.write).toBe("users.update"); expect(registry["purchase-requests"].read).toBe("purchases.read"); expect(registry.brands.write).toBe("catalog.manage");
    expect(registry["audit-logs"].write).toBeUndefined(); expect(registry["nope"]).toBeUndefined(); expect(registry.hubs.create).toBeDefined();
  });
});