import { describe, it, expect, beforeAll, beforeEach, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", async () => ({ db: await (await import("./helpers/db")).makeDb() }));
vi.mock("@/lib/cloudinary", () => ({ verifyUploaded: vi.fn(async (id: string) => ({ url: `https://res.test/${id}.jpg` })), destroyImage: vi.fn(async () => {}), photoUploadSignature: vi.fn() }));
vi.mock("@/lib/email", () => ({ sendEmail: vi.fn(async () => true) }));

import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import * as s from "@/db/schema";
import { HttpError } from "@/lib/api";
import { sendEmail } from "@/lib/email";
import { destroyImage } from "@/lib/cloudinary";
import * as auth from "@/modules/auth/auth.service";
import { hashToken } from "@/modules/auth/reset-token";
import * as sell from "@/modules/sell/sell.service";
import { updateStatus } from "@/modules/vehicles/vehicles.service";
import { withdrawVehicle } from "@/modules/vehicles/vehicles.owner";
import { exportInventoryCsv, importDrafts, bulkWithdraw, IMPORT_TEMPLATE, IMPORT_COLUMNS } from "@/modules/dealer/bulk";
import { listNotifications } from "@/modules/notifications/notifications.service";
import { getPublishedVehicle } from "@/modules/vehicles/vehicles.details";
import { parseCsv } from "@/lib/csv";

const mail = vi.mocked(sendEmail), destroy = vi.mocked(destroyImage);
const U: Record<string, string> = {};
const code = async (p: Promise<unknown>) => { try { await p; } catch (e) { return e instanceof HttpError ? e.status : (e as { issues?: unknown[] }).issues ? 422 : 500; } return 0; };
let n = 0; const ip = () => `10.6.0.${++n}`;
let BRAND: string, MODEL: string, VAR: string;
const PW = "Sup3rSecret99";
const token = () => /token=([a-f0-9]{64})/.exec(mail.mock.calls.at(-1)![0].text)![1];
const claims = (o: Partial<{ sub: string; email: string; emailVerified: boolean; name: string }> = {}) => ({ sub: "g-1", email: "gina@x.test", emailVerified: true, name: "Gina G", ...o });

async function mk(key: string, role: string, extra: Partial<typeof s.users.$inferInsert> = {}) { const [u] = await db.insert(s.users).values({ email: `${key}@x.test`, name: key, status: "active", emailVerifiedAt: new Date(), ...extra }).returning(); U[key] = u.id; const [r] = await db.select().from(s.roles).where(eq(s.roles.name, role)); await db.insert(s.userRoles).values({ userId: u.id, roleId: r.id }); return u; }
async function draft(owner: string, over: Record<string, unknown> = {}) {
  const d = await sell.createDraft(owner);
  await sell.saveDraft(owner, d.id, { brandId: BRAND, modelId: MODEL, variantId: VAR, manufacturingYear: 2020, registrationYear: 2020, registrationNumber: "HR05AB1234", kmDriven: 30000, ownershipCount: 1, colour: "white", insuranceType: "none", expectedPrice: 650000, city: "Karnal", description: "Clean", features: ["Sunroof"], ...over });
  for (const c of ["front", "rear", "left", "right", "interior", "dashboard"]) await sell.addPhoto(owner, d.id, c, `carix24/vehicles/${d.vehicleId}/${c}/orig`);
  await sell.addDocument(owner, d.id, { kind: "rc", path: `${d.vehicleId}/rc.pdf`, mime: "application/pdf", size: 10 }); return d;
}
const listing = async (owner: string) => sell.submitDraft(owner, (await draft(owner)).id);
beforeAll(async () => {
  await db.insert(s.roles).values(["super_admin", "admin", "staff", "buyer", "seller", "dealer"].map((name) => ({ name })));
  const [b] = await db.insert(s.brands).values({ name: "Honda", slug: "honda" }).returning(); BRAND = b.id; const [m] = await db.insert(s.carModels).values({ brandId: b.id, name: "City", slug: "city", bodyType: "sedan" }).returning(); MODEL = m.id;
  const [v] = await db.insert(s.carVariants).values({ modelId: m.id, name: "VX CVT", fuelType: "petrol", transmission: "automatic" }).returning(); VAR = v.id;
  await mk("seller", "seller"); await mk("seller2", "seller"); await mk("dealer", "dealer"); await mk("admin", "admin"); await db.insert(s.dealers).values({ userId: U.dealer, businessName: "Karnal Motors" });
  const [ap] = await db.insert(s.permissions).values({ key: "vehicles.approve" }).returning(); const [ar] = await db.select().from(s.roles).where(eq(s.roles.name, "admin")); await db.insert(s.rolePermissions).values({ roleId: ar.id, permissionId: ap.id });
});
beforeEach(() => { mail.mockClear(); destroy.mockClear(); });

describe("google sign-in (account rules)", () => {
  it("creates a verified buyer with no password, then recognises the same Google account", async () => {
    const a = await auth.signInWithGoogle(claims()); expect(a).toMatchObject({ name: "Gina G", role: "buyer" }); const [u] = await db.select().from(s.users).where(eq(s.users.id, a.id));
    expect(u).toMatchObject({ googleSub: "g-1", status: "active", passwordHash: null }); expect(u.emailVerifiedAt).not.toBeNull(); expect((await auth.signInWithGoogle(claims({ email: "changed@x.test" }))).id).toBe(a.id); // matched by Google's stable id, not by email
  });
  it("can register a seller (with the seller profile row), and never a dealer or admin", async () => {
    const a = await auth.signInWithGoogle(claims({ sub: "g-2", email: "sam@x.test" }), "seller"); expect(a.role).toBe("seller"); expect(await db.select().from(s.sellers).where(eq(s.sellers.userId, a.id))).toHaveLength(1);
    const b = await auth.signInWithGoogle(claims({ sub: "g-3", email: "dave@x.test" }), "dealer" as never); expect((await db.select().from(s.dealers).where(eq(s.dealers.userId, b.id))).length).toBe(0);
  });
  it("links to an existing verified account and keeps its password", async () => {
    await auth.register({ name: "Pat", email: "pat@x.test", phone: "9400000001", password: PW, role: "buyer" }, ip()); const [u0] = await db.select().from(s.users).where(eq(s.users.email, "pat@x.test")); await db.update(s.users).set({ emailVerifiedAt: new Date() }).where(eq(s.users.id, u0.id));
    expect((await auth.signInWithGoogle(claims({ sub: "g-4", email: "pat@x.test" }))).id).toBe(u0.id); expect((await auth.login("pat@x.test", PW, ip())).id).toBe(u0.id);
  });
  it("does not trust an UNVERIFIED local account: its password is removed so a pre-registering attacker is locked out", async () => {
    await auth.register({ name: "Vic", email: "victim@x.test", phone: "9400000002", password: "Attack3rKnows1", role: "buyer" }, ip()); const [u0] = await db.select().from(s.users).where(eq(s.users.email, "victim@x.test")); expect(u0.emailVerifiedAt).toBeNull();
    expect((await auth.signInWithGoogle(claims({ sub: "g-5", email: "victim@x.test" }))).id).toBe(u0.id); const [u1] = await db.select().from(s.users).where(eq(s.users.id, u0.id));
    expect(u1.passwordHash).toBeNull(); expect(u1.passwordChangedAt).not.toBeNull(); expect(u1.emailVerifiedAt).not.toBeNull(); expect(await code(auth.login("victim@x.test", "Attack3rKnows1", ip()))).toBe(401);
    expect((await db.select().from(s.auditLogs).where(eq(s.auditLogs.entityId, u0.id))).map((a) => a.action)).toContain("user.google_link_cleared_unverified_password");
  });
  it("refuses unverified Google emails, suspended accounts and staff accounts", async () => {
    expect(await code(auth.signInWithGoogle(claims({ sub: "g-6", email: "u@x.test", emailVerified: false })))).toBe(401); expect(await db.select().from(s.users).where(eq(s.users.email, "u@x.test"))).toHaveLength(0);
    const g = await auth.signInWithGoogle(claims({ sub: "g-7", email: "susp@x.test" })); await db.update(s.users).set({ status: "suspended" }).where(eq(s.users.id, g.id)); expect(await code(auth.signInWithGoogle(claims({ sub: "g-7", email: "susp@x.test" })))).toBe(403);
    expect(await code(auth.signInWithGoogle(claims({ sub: "g-8", email: "admin@x.test" })))).toBe(403); // staff-only account
  });
});
describe("email verification", () => {
  it("emails a link; confirming it marks the email verified; the link works once", async () => {
    await auth.register({ name: "Eve", email: "eve@x.test", phone: "9400000003", password: PW, role: "seller" }, ip()); const [u] = await db.select().from(s.users).where(eq(s.users.email, "eve@x.test")); U.eve = u.id;
    await auth.sendEmailVerification(u.id); expect(mail.mock.calls[0][0]).toMatchObject({ to: "eve@x.test", subject: "Confirm your Carix24 email address" }); const t = token();
    expect((await db.select().from(s.passwordResetTokens).where(eq(s.passwordResetTokens.userId, u.id)))[0]).toMatchObject({ purpose: "verify_email", tokenHash: hashToken(t) });
    await auth.verifyEmail(t); expect((await db.select().from(s.users).where(eq(s.users.id, u.id)))[0].emailVerifiedAt).not.toBeNull(); expect(await code(auth.verifyEmail(t))).toBe(400); expect(await code(auth.sendEmailVerification(u.id))).toBe(400);
  });
  it("tokens cannot be used for another purpose, expire, and requests are rate limited", async () => {
    const u = await mk("frank", "buyer", { emailVerifiedAt: null, passwordHash: "$2a$12$" + "a".repeat(53) }); await auth.sendEmailVerification(u.id); const vt = token();
    expect(await code(auth.resetPassword(vt, "Br4ndNewPass77"))).toBe(400); // a verification link must not reset a password
    await auth.requestPasswordReset("frank@x.test", ip()); const rt = token(); expect(await code(auth.verifyEmail(rt))).toBe(400); // and a reset link must not verify an email
    await db.update(s.passwordResetTokens).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(s.passwordResetTokens.tokenHash, hashToken(vt))); expect(await code(auth.verifyEmail(vt))).toBe(400); expect(await code(auth.verifyEmail("garbage"))).toBe(400);
    for (let i = 0; i < 4; i++) await auth.sendEmailVerification(u.id); expect(await code(auth.sendEmailVerification(u.id))).toBe(429); // 1 + 4 = the limit of 5 per hour
  });
  it("a listing cannot be submitted until the email is verified", async () => {
    const u = await mk("gus", "seller", { emailVerifiedAt: null }), d = await draft(U.gus); expect(await code(sell.submitDraft(u.id, d.id))).toBe(403);
    await auth.sendEmailVerification(u.id); await auth.verifyEmail(token()); expect((await sell.submitDraft(u.id, d.id)).slug).toMatch(/^2020-honda-city-vx-cvt-/);
  });
});
describe("editing a listing after submission", () => {
  it("reopens as a draft with the listing's data, lets the owner change it, and resubmits the same listing for review", async () => {
    const car = await listing(U.seller); await updateStatus(car.id, "correction_requested", U.admin, "Front photo is blurry"); const before = (await db.select().from(s.vehicles).where(eq(s.vehicles.id, car.id)))[0];
    const d = await sell.startEdit(U.seller, car.id); expect(d.vehicleId).toBe(car.id); expect((await sell.startEdit(U.seller, car.id)).id).toBe(d.id);
    const data = (await sell.getDraft(U.seller, d.id)).data as Record<string, unknown> & { photos: unknown[]; documents: unknown[] }; expect(data).toMatchObject({ editing: true, kmDriven: 30000, registrationNumber: "HR05AB1234", colour: "white", expectedPrice: 650000, features: ["Sunroof"], brandId: BRAND }); expect(data.photos).toHaveLength(6); expect(data.documents).toHaveLength(1);
    await sell.saveDraft(U.seller, d.id, { kmDriven: 28000, expectedPrice: 640000 }); await sell.addPhoto(U.seller, d.id, "front", `carix24/vehicles/${car.id}/front/new`); expect(destroy).not.toHaveBeenCalled(); // the old photo survives until the edit is actually submitted
    mail.mockClear(); const r = await sell.submitDraft(U.seller, d.id); expect(r).toEqual({ id: car.id, slug: car.slug });
    const [v] = await db.select().from(s.vehicles).where(eq(s.vehicles.id, car.id)); expect(v).toMatchObject({ kmDriven: 28000, expectedPrice: "640000.00", status: "pending", slug: before.slug }); expect(v.sellingPrice).toBeNull();
    const imgs = await db.select().from(s.vehicleImages).where(eq(s.vehicleImages.vehicleId, car.id)); expect(imgs).toHaveLength(6); expect(imgs.find((i) => i.isPrimary)!.publicId).toMatch(/\/front\/new$/);
    expect(destroy).toHaveBeenCalledWith(`carix24/vehicles/${car.id}/front/orig`); expect((await db.select().from(s.vehicleStatusHistory).where(eq(s.vehicleStatusHistory.vehicleId, car.id))).map((h) => h.note)).toContain("Resubmitted after edits");
    expect((await listNotifications(U.admin)).map((x) => x.title)).toContain("Listing updated for review"); expect(await db.select().from(s.vehicleDrafts).where(eq(s.vehicleDrafts.vehicleId, car.id))).toHaveLength(0); expect(await db.select().from(s.vehicles).where(eq(s.vehicles.slug, car.slug))).toHaveLength(1);
  });
  it("abandoning an edit never destroys the live listing's photos, only newly uploaded ones", async () => {
    const car = await listing(U.seller); const d = await sell.startEdit(U.seller, car.id); await sell.addPhoto(U.seller, d.id, "gallery", `carix24/vehicles/${car.id}/gallery/extra`); await sell.removePhoto(U.seller, d.id, `carix24/vehicles/${car.id}/rear/orig`); expect(destroy).not.toHaveBeenCalled();
    await sell.deleteDraft(U.seller, d.id); expect(destroy.mock.calls.map((c) => c[0])).toEqual([`carix24/vehicles/${car.id}/gallery/extra`]); expect(await db.select().from(s.vehicleImages).where(eq(s.vehicleImages.vehicleId, car.id))).toHaveLength(6);
  });
  it("is allowed for rejected and withdrawn listings, and blocked for live ones and other people's", async () => {
    const live = await listing(U.seller); await updateStatus(live.id, "published", U.admin); expect(await code(sell.startEdit(U.seller, live.id))).toBe(409); expect(await code(sell.startEdit(U.seller2, live.id))).toBe(404);
    await withdrawVehicle(U.seller, live.id); expect((await sell.startEdit(U.seller, live.id)).vehicleId).toBe(live.id); const rej = await listing(U.seller); await updateStatus(rej.id, "rejected", U.admin, "no"); expect((await sell.startEdit(U.seller, rej.id)).vehicleId).toBe(rej.id);
    expect(await code(sell.startEdit(U.seller, "00000000-0000-4000-8000-000000000000"))).toBe(404);
  });
  it("cannot be used to hijack a listing through a crafted draft, or after it went live", async () => {
    const car = await listing(U.seller); const d = await sell.startEdit(U.seller, car.id); await updateStatus(car.id, "published", U.admin); expect(await code(sell.submitDraft(U.seller, d.id))).toBe(409); expect((await getPublishedVehicle(car.slug, false))?.km).toBe(30000);
  });
});
describe("dealer bulk tools", () => {
  const csv = (rows: string[]) => `${IMPORT_COLUMNS.join(",")}\r\n${rows.join("\r\n")}`;
  const good = (reg = "HR05AB1234") => `honda,city,vx cvt,2021,2021,${reg},34000,1,white,comprehensive,2027-03-31,985000,Chandigarh,"Single owner, full history"`;
  it("ships an import template that is itself valid", async () => { expect(parseCsv(IMPORT_TEMPLATE)[0]).toEqual(IMPORT_COLUMNS); const r = await importDrafts(U.dealer, IMPORT_TEMPLATE); expect(r).toMatchObject({ totalRows: 1, created: 1, errors: [] }); });
  it("creates a draft per valid row and reports each bad row by line number", async () => {
    const r = await importDrafts(U.dealer, csv([good("HR05AB1111"), "Maruti,Swift,ZXI,2020,2020,HR05AB2222,1000,1,white,none,,500000,Karnal,", "honda,civic,VX,2020,2020,HR05AB3333,1000,1,white,none,,500000,Karnal,", "honda,city,Nope,2020,2020,HR05AB4444,1000,1,white,none,,500000,Karnal,", good("BADREG"), "honda,city,vx cvt,2020,2020,HR05AB5555,1000,1,white,none,,500000,", good("HR05AB6666")]));
    expect(r.totalRows).toBe(7); expect(r.created).toBe(2); expect(r.errors.map((e) => e.line)).toEqual([3, 4, 5, 6, 7]); expect(r.errors[0].message).toMatch(/Unknown brand/); expect(r.errors[1].message).toMatch(/Unknown model/); expect(r.errors[2].message).toMatch(/Unknown variant/); expect(r.errors[3].message).toMatch(/registration number/i); expect(r.errors[4].message).toMatch(/city/i);
    const drafts = await sell.listDrafts(U.dealer); const d = drafts.find((x) => (x.data as { registrationNumber?: string }).registrationNumber === "HR05AB1111")!; expect(d.data).toMatchObject({ brandId: BRAND, variantId: VAR, kmDriven: 34000, expectedPrice: 985000, description: "Single owner, full history", city: "Chandigarh", photos: [], documents: [] });
  });
  it("matches names ignoring case and spaces, and a draft can then go through the normal flow once photos and documents are added", async () => {
    await importDrafts(U.dealer, csv(["  HONDA , City , VX cvt ,2019,2019,HR05AB7777,500,1,white,none,,450000,Punjab,"])); const d = (await sell.listDrafts(U.dealer)).find((x) => (x.data as { registrationNumber?: string }).registrationNumber === "HR05AB7777")!;
    const id = (await db.select().from(s.vehicleDrafts).where(eq(s.vehicleDrafts.id, d.id)))[0].vehicleId; for (const c of ["front", "rear", "left", "right", "interior", "dashboard"]) await sell.addPhoto(U.dealer, d.id, c, `carix24/vehicles/${id}/${c}/x`); await sell.addDocument(U.dealer, d.id, { kind: "rc", path: `${id}/rc.pdf`, mime: "application/pdf", size: 5 });
    expect((await sell.submitDraft(U.dealer, d.id)).id).toBe(id); expect((await db.select().from(s.vehicles).where(eq(s.vehicles.id, id)))[0].dealerId).not.toBeNull();
  });
  it("rejects bad files: no rows, missing columns, too many rows, too large, and limits the daily count", async () => {
    const d2 = (await mk("dealer2", "dealer")).id; // fresh account so the daily quota starts at zero
    expect(await code(importDrafts(d2, IMPORT_COLUMNS.join(",")))).toBe(422); expect(await code(importDrafts(d2, "brand,model\r\nhonda,city"))).toBe(422);
    expect(await code(importDrafts(d2, csv(Array.from({ length: 101 }, (_, i) => good(`HR05AB${1000 + i}`)))))).toBe(422); expect(await code(importDrafts(d2, "x".repeat(200_001)))).toBe(413); // too-large files are refused before they count against the quota
    for (let i = 0; i < 2; i++) await importDrafts(d2, csv([good("HR05AB9999")])); expect(await code(importDrafts(d2, csv([good()])))).toBe(429); expect(await sell.listDrafts(d2)).toHaveLength(2);
  });
  it("exports only the dealer's own inventory as spreadsheet-safe CSV", async () => {
    await db.update(s.brands).set({ name: "=HYPERLINK(\"http://evil\")" }).where(eq(s.brands.id, BRAND)); const own = await listing(U.dealer); await listing(U.seller);
    const rows = parseCsv(await exportInventoryCsv(U.dealer)); expect(rows[0]).toEqual(["id", "brand", "model", "variant", "year", "status", "price_inr", "views", "purchase_requests", "test_drives", "created"]); expect(rows.slice(1).map((r) => r[0])).toContain(own.id);
    expect(rows.slice(1).every((r) => r[1].startsWith("'="))).toBe(true); expect(rows.length).toBeGreaterThanOrEqual(2); await db.update(s.brands).set({ name: "Honda" }).where(eq(s.brands.id, BRAND));
  });
  it("withdraws many at once, skipping what is not theirs or not withdrawable, and validates the selection", async () => {
    const a = await listing(U.dealer), b = await listing(U.dealer), other = await listing(U.seller); await updateStatus(b.id, "rejected", U.admin, "no");
    expect(await bulkWithdraw(U.dealer, [a.id, b.id, other.id])).toEqual({ withdrawn: 1, skipped: 2 }); expect((await db.select().from(s.vehicles).where(eq(s.vehicles.id, a.id)))[0].status).toBe("inactive"); expect((await db.select().from(s.vehicles).where(eq(s.vehicles.id, other.id)))[0].status).toBe("pending");
    expect(await code(bulkWithdraw(U.dealer, []))).toBe(422); expect(await code(bulkWithdraw(U.dealer, ["not-a-uuid"]))).toBe(422); expect(await code(bulkWithdraw(U.dealer, Array.from({ length: 101 }, () => a.id)))).toBe(422);
  });
});
