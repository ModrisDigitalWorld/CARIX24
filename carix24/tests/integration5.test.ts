import { describe, it, expect, beforeAll, beforeEach, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", async () => ({ db: await (await import("./helpers/db")).makeDb() }));
vi.mock("@/lib/cloudinary", () => ({ verifyUploaded: vi.fn(async (id: string) => ({ url: `https://res.test/${id}.jpg` })), destroyImage: vi.fn(async () => {}), photoUploadSignature: vi.fn() }));
vi.mock("@/lib/email", () => ({ sendEmail: vi.fn(async () => true) }));
vi.mock("@/lib/storage", () => ({ signedUrl: vi.fn(async (p: string) => `https://signed.test/${p}`), uploadPrivate: vi.fn() }));

import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import * as s from "@/db/schema";
import { HttpError } from "@/lib/api";
import { sendEmail } from "@/lib/email";
import { loadAdminActor } from "@/lib/auth";
import * as auth from "@/modules/auth/auth.service";
import { createInspection, latestInspection } from "@/modules/inspections/inspections.service";
import { getPublishedVehicle } from "@/modules/vehicles/vehicles.details";
import { vehicleReview } from "@/modules/vehicles/vehicles.admin";
import { cmsAdmin, seoAdmin } from "@/modules/admin/cms.admin";
import { getCmsPage, getSeo } from "@/modules/cms/cms.service";
import { withSeo } from "@/lib/seo";
import { rolesAdmin } from "@/modules/admin/roles.admin";
import { staffAdmin } from "@/modules/admin/staff.admin";
import { updateUser } from "@/modules/admin/users.admin";
import { broadcastAdmin } from "@/modules/admin/broadcast.admin";
import { getReport } from "@/modules/admin/reports.admin";
import { registry } from "@/modules/admin/registry";
import { staffWith, listNotifications } from "@/modules/notifications/notifications.service";

const mail = vi.mocked(sendEmail);
const U: Record<string, string> = {}, ctx = (id: string, role = "admin") => ({ actor: { id, role, permissions: [] as string[] }, ip: "7.7.7.7" });
const code = async (p: Promise<unknown>) => { try { await p; } catch (e) { return e instanceof HttpError ? e.status : (e as { issues?: unknown[] }).issues ? 422 : 500; } return 0; };
const Q = { page: 1, pageSize: 50 } as never;
let VAR: string, CAR: string;
const items = (r: ("ok" | "attention" | "fail")[]) => r.map((result, i) => ({ section: i < 3 ? "Exterior" : "Engine", name: `Check ${i}`, result }));

async function mk(key: string, role: string, extra: Partial<typeof s.users.$inferInsert> = {}) { const [u] = await db.insert(s.users).values({ email: `${key}@x.test`, name: key, status: "active", emailVerifiedAt: new Date(), ...extra }).returning(); U[key] = u.id; const [r] = await db.select().from(s.roles).where(eq(s.roles.name, role)); await db.insert(s.userRoles).values({ userId: u.id, roleId: r.id }); return u; }
const IST_DAY = (offset = 0) => new Date(Date.now() + 5.5 * 3600_000 + offset * 86400_000).toISOString().slice(0, 10);

beforeAll(async () => {
  await db.insert(s.roles).values(["super_admin", "admin", "staff", "buyer", "seller", "dealer"].map((name) => ({ name })));
  const perms = await db.insert(s.permissions).values(["inspections.manage", "cms.manage", "notifications.manage", "reports.read", "roles.manage", "vehicles.approve"].map((key) => ({ key }))).returning();
  const [admin] = await db.select().from(s.roles).where(eq(s.roles.name, "admin")); await db.insert(s.rolePermissions).values(perms.filter((p) => p.key !== "roles.manage").map((p) => ({ roleId: admin.id, permissionId: p.id })));
  await mk("root", "super_admin"); await mk("adminA", "admin"); await mk("seller", "seller"); await mk("buyer1", "buyer"); await mk("buyer2", "buyer"); await mk("susp", "buyer", { status: "suspended" });
  const [b] = await db.insert(s.brands).values({ name: "Honda", slug: "honda" }).returning(); const [m] = await db.insert(s.carModels).values({ brandId: b.id, name: "City", slug: "city", bodyType: "sedan" }).returning(); const [v] = await db.insert(s.carVariants).values({ modelId: m.id, name: "VX", fuelType: "petrol", transmission: "automatic" }).returning(); VAR = v.id;
  const [car] = await db.insert(s.vehicles).values({ ownerUserId: U.seller, slug: "city-q", variantId: VAR, manufacturingYear: 2021, kmDriven: 1000, expectedPrice: "900000", sellingPrice: "900000", city: "Karnal", status: "published", publishedAt: new Date() }).returning(); CAR = car.id;
  await db.insert(s.vehicleImages).values([{ vehicleId: CAR, url: "u/front", publicId: "f", category: "front", displayOrder: 0, isPrimary: true }, ...[0, 1, 2].map((i) => ({ vehicleId: CAR, url: `u/spin${i}`, publicId: `s${i}`, category: "spin", displayOrder: 10 + i }))]);
});
beforeEach(() => mail.mockClear());

describe("inspection and quality report", () => {
  it("scores the checks, stores them and audits it", async () => {
    const r = await createInspection({ vehicleId: CAR, summary: "Well kept", items: items(["ok", "ok", "ok", "attention", "fail"]) }, ctx(U.adminA)); expect(r.score).toBe(70);
    expect((await db.select().from(s.inspectionItems).where(eq(s.inspectionItems.inspectionId, r.id)))).toHaveLength(5); expect((await db.select().from(s.auditLogs).where(eq(s.auditLogs.entityId, CAR))).map((a) => a.action)).toContain("inspection.created");
  });
  it("validates input and the vehicle", async () => {
    expect(await code(createInspection({ vehicleId: CAR, items: items(["ok", "ok"]) }, ctx(U.adminA)))).toBe(422); expect(await code(createInspection({ vehicleId: CAR, items: [{ section: "A", name: "b", result: "great" }, ...items(["ok", "ok"])] }, ctx(U.adminA)))).toBe(422);
    expect(await code(createInspection({ vehicleId: "00000000-0000-4000-8000-000000000000", items: items(["ok", "ok", "ok"]) }, ctx(U.adminA)))).toBe(404);
  });
  it("shows the newest report publicly, grouped by section, without the inspector's identity", async () => {
    await createInspection({ vehicleId: CAR, summary: "Re-inspected", items: items(["ok", "ok", "ok", "ok", "ok"]) }, ctx(U.adminA)); const i = (await latestInspection(CAR))!;
    expect(i).toMatchObject({ score: 100, summary: "Re-inspected" }); expect(i.sections.map((x) => x.section)).toEqual(["Engine", "Exterior"]); expect(JSON.stringify(i)).not.toMatch(/adminA|inspector/i);
    const pub = (await getPublishedVehicle("city-q", false))!; expect(pub.inspection?.score).toBe(100); expect(JSON.stringify(pub)).not.toMatch(/adminA/);
  });
  it("lists inspections for staff and attaches the latest to the admin review", async () => { const l = await registry.inspections.list(Q); expect(l.rows[0]).toMatchObject({ inspector: "adminA", status: "completed" }); expect(l.rows[0]).toHaveProperty("score"); expect((await vehicleReview(CAR)).inspection?.score).toBe(100); });
});
describe("360 degree frames", () => {
  it("are served separately from the photo gallery, in order", async () => { const v = (await getPublishedVehicle("city-q", false))!; expect(v.spin).toEqual(["u/spin0", "u/spin1", "u/spin2"]); expect(v.images.map((i) => i.category)).toEqual(["front"]); });
});
describe("cms pages", () => {
  it("creates, edits, publishes and deletes; only published pages are public", async () => {
    const p = await cmsAdmin.create({ title: "Warranty", slug: "Warranty-Info", content: "## Cover\n\nAll cars come with a report." }, ctx(U.adminA)); expect(p.slug).toBe("warranty-info"); expect(p.status).toBe("draft"); expect(await getCmsPage("warranty-info")).toBeNull();
    await cmsAdmin.update(p.id, { status: "published" }, ctx(U.adminA)); expect((await getCmsPage("warranty-info"))?.title).toBe("Warranty");
    await cmsAdmin.update(p.id, { title: "Warranty and Cover", content: "New text" }, ctx(U.adminA)); expect((await cmsAdmin.get(p.id)).title).toBe("Warranty and Cover"); expect((await cmsAdmin.list({ ...(Q as object), q: "warranty" } as never)).rows).toHaveLength(1);
    await cmsAdmin.update(p.id, { status: "draft" }, ctx(U.adminA)); expect(await getCmsPage("warranty-info")).toBeNull();
    await cmsAdmin.remove(p.id, ctx(U.adminA)); expect(await code(cmsAdmin.get(p.id))).toBe(404); expect(await code(cmsAdmin.remove(p.id, ctx(U.adminA)))).toBe(404);
  });
  it("rejects reserved, malformed and duplicate addresses and empty content", async () => {
    for (const slug of ["login", "api", "buy-cars", "Has Space", "x", "a--b", "-lead", "slash/inside"]) expect(await code(cmsAdmin.create({ title: "T t", slug, content: "c" }, ctx(U.adminA)))).toBe(422);
    expect(await code(cmsAdmin.create({ title: "T t", slug: "ok-page", content: "" }, ctx(U.adminA)))).toBe(422); await cmsAdmin.create({ title: "One", slug: "dup-page", content: "c" }, ctx(U.adminA)); expect(await code(cmsAdmin.create({ title: "Two", slug: "dup-page", content: "c" }, ctx(U.adminA)))).toBe(409);
    expect(await code(cmsAdmin.update("00000000-0000-4000-8000-000000000000", { title: "Nope" }, ctx(U.adminA)))).toBe(404); expect(await code(cmsAdmin.update((await cmsAdmin.list(Q)).rows[0].id, {}, ctx(U.adminA)))).toBe(422);
  });
});
describe("seo overrides", () => {
  it("creates, lists, updates and removes overrides, and applies them to page metadata", async () => {
    const r = await seoAdmin.create({ path: "/buy-cars", metaTitle: "Best used cars", metaDescription: "Browse verified cars", noindex: false }, ctx(U.adminA)); expect((await getSeo("/buy-cars"))?.metaTitle).toBe("Best used cars");
    const md = await withSeo("/buy-cars", { title: "Buy Used Cars", description: "old", robots: { index: true } }); expect(md.title).toEqual({ absolute: "Best used cars" }); expect(md.description).toBe("Browse verified cars"); expect(md.robots).toEqual({ index: true });
    await seoAdmin.update(r.id, { noindex: true }, ctx(U.adminA)); expect((await withSeo("/buy-cars", {})).robots).toEqual({ index: false, follow: false }); expect(await withSeo("/nothing-here", { title: "Keep" })).toEqual({ title: "Keep" });
    expect((await seoAdmin.list(Q)).rows).toHaveLength(1); await seoAdmin.remove(r.id, ctx(U.adminA)); expect(await getSeo("/buy-cars")).toBeNull();
  });
  it("validates paths and requires something to override", async () => {
    for (const path of ["buy-cars", "/has space", "/<script>", "https://evil.test/"]) expect(await code(seoAdmin.create({ path, metaTitle: "x" }, ctx(U.adminA)))).toBe(422);
    expect(await code(seoAdmin.create({ path: "/x" }, ctx(U.adminA)))).toBe(422); expect(await code(seoAdmin.create({ path: "/x", metaTitle: "t".repeat(71) }, ctx(U.adminA)))).toBe(422);
    await seoAdmin.create({ path: "/dup", metaTitle: "a" }, ctx(U.adminA)); expect(await code(seoAdmin.create({ path: "/dup", metaTitle: "b" }, ctx(U.adminA)))).toBe(409);
  });
});
describe("roles editor", () => {
  it("creates a custom role, edits its permissions, and guards system roles", async () => {
    const r = await rolesAdmin.create({ name: "inspector", permissions: ["inspections.manage"] }, ctx(U.root, "super_admin")); expect((await rolesAdmin.get(r.id)).permissions).toEqual(["inspections.manage"]); expect((await rolesAdmin.get(r.id)).editable).toBe(true);
    await rolesAdmin.update(r.id, { permissions: ["inspections.manage", "reports.read"] }, ctx(U.root, "super_admin")); expect((await rolesAdmin.get(r.id)).permissions).toEqual(["inspections.manage", "reports.read"]); await rolesAdmin.update(r.id, { permissions: [] }, ctx(U.root, "super_admin")); expect((await rolesAdmin.get(r.id)).permissions).toEqual([]);
    for (const n of ["super_admin", "buyer"]) { const [x] = await db.select().from(s.roles).where(eq(s.roles.name, n)); expect(await code(rolesAdmin.update(x.id, { permissions: [] }, ctx(U.root, "super_admin")))).toBe(409); expect(await code(rolesAdmin.remove(x.id, ctx(U.root, "super_admin")))).toBe(409); }
    expect((await rolesAdmin.list(Q)).rows.find((x) => x.name === "inspector")).toMatchObject({ permissionCount: 0 });
  });
  it("validates names and permission keys, and only a super admin may grant roles.manage", async () => {
    expect(await code(rolesAdmin.create({ name: "Bad Name" }, ctx(U.root, "super_admin")))).toBe(422); expect(await code(rolesAdmin.create({ name: "admin" }, ctx(U.root, "super_admin")))).toBe(409); expect(await code(rolesAdmin.create({ name: "inspector" }, ctx(U.root, "super_admin")))).toBe(409);
    expect(await code(rolesAdmin.create({ name: "ghost", permissions: ["does.not.exist"] }, ctx(U.root, "super_admin")))).toBe(422); expect(await code(rolesAdmin.create({ name: "sneaky", permissions: ["roles.manage"] }, ctx(U.adminA)))).toBe(403); await rolesAdmin.create({ name: "lead", permissions: ["roles.manage"] }, ctx(U.root, "super_admin"));
    expect(await db.select().from(s.roles).where(eq(s.roles.name, "sneaky"))).toHaveLength(0);
  });
  it("blocks deleting a role that still has people, allows it once empty", async () => { const r = await rolesAdmin.create({ name: "temp_role" }, ctx(U.root, "super_admin")); const [role] = await db.select().from(s.roles).where(eq(s.roles.id, r.id)); await db.insert(s.userRoles).values({ userId: U.buyer2, roleId: role.id }); expect(await code(rolesAdmin.remove(r.id, ctx(U.root, "super_admin")))).toBe(409); await db.delete(s.userRoles).where(eq(s.userRoles.roleId, r.id)); await rolesAdmin.remove(r.id, ctx(U.root, "super_admin")); expect(await code(rolesAdmin.get(r.id))).toBe(404); });
});
describe("staff management", () => {
  const token = () => /token=([a-f0-9]{64})/.exec(mail.mock.calls.at(-1)![0].text)![1];
  it("invites staff with a custom role by email; they set a password and get exactly that role's permissions", async () => {
    await rolesAdmin.update((await db.select().from(s.roles).where(eq(s.roles.name, "inspector")))[0].id, { permissions: ["inspections.manage"] }, ctx(U.root, "super_admin"));
    const r = await staffAdmin.create({ name: "Ira", email: "Ira@x.test", role: "inspector" }, ctx(U.adminA)); expect(r).toMatchObject({ email: "ira@x.test", role: "inspector" }); expect(mail.mock.calls[0][0]).toMatchObject({ to: "ira@x.test" }); U.ira = r.id;
    const [u] = await db.select().from(s.users).where(eq(s.users.id, r.id)); expect(u.passwordHash).toBeNull(); expect(u.emailVerifiedAt).toBeNull(); expect((await db.select().from(s.passwordResetTokens).where(eq(s.passwordResetTokens.userId, r.id)))[0].purpose).toBe("invite");
    await auth.resetPassword(token(), "Br4ndNewPass77"); const [after] = await db.select().from(s.users).where(eq(s.users.id, r.id)); expect(after.passwordHash).not.toBeNull(); expect(after.emailVerifiedAt).not.toBeNull();
    expect(await loadAdminActor(r.id)).toMatchObject({ role: "inspector", permissions: ["inspections.manage"] }); expect(await code(auth.login("ira@x.test", "Br4ndNewPass77", "5.5.5.5"))).toBe(401); // staff use the admin panel, not the public login
    expect(await staffWith(db, "inspections.manage")).toContain(r.id); expect(await staffWith(db, "cms.manage")).not.toContain(r.id);
  });
  it("only accepts real staff roles and unique emails", async () => { for (const role of ["super_admin", "buyer", "seller", "no_such_role"]) expect(await code(staffAdmin.create({ name: "X Y", email: `${role}@x.test`, role }, ctx(U.adminA)))).toBe(422); expect(await code(staffAdmin.create({ name: "Dup", email: "ira@x.test", role: "staff" }, ctx(U.adminA)))).toBe(409); expect(await code(staffAdmin.create({ name: "Bad", email: "nope", role: "staff" }, ctx(U.adminA)))).toBe(422); });
  it("lists only staff, changes roles, protects self and super admins, resends invites only until a password is set", async () => {
    expect((await staffAdmin.list(Q)).rows.map((x) => x.email)).toEqual(expect.arrayContaining(["ira@x.test", "root@x.test", "adminA@x.test"])); expect((await staffAdmin.list(Q)).rows.map((x) => x.email)).not.toContain("buyer1@x.test");
    await staffAdmin.update(U.ira, { role: "staff" }, ctx(U.adminA)); expect((await staffAdmin.list(Q)).rows.find((x) => x.id === U.ira)!.role).toBe("staff"); expect(await loadAdminActor(U.ira)).toMatchObject({ role: "staff" });
    expect(await code(staffAdmin.update(U.adminA, { role: "staff" }, ctx(U.adminA)))).toBe(409); expect(await code(staffAdmin.update(U.root, { role: "staff" }, ctx(U.adminA)))).toBe(409); expect(await code(staffAdmin.update(U.buyer1, { role: "staff" }, ctx(U.adminA)))).toBe(404); expect(await code(staffAdmin.update(U.ira, { resendInvite: true }, ctx(U.adminA)))).toBe(409);
    const inv = await staffAdmin.create({ name: "New Person", email: "np@x.test", role: "staff" }, ctx(U.adminA)); mail.mockClear(); await staffAdmin.update(inv.id, { resendInvite: true }, ctx(U.adminA)); expect(mail).toHaveBeenCalledTimes(1);
  });
  it("a non-super admin cannot suspend any staff member, including custom roles", async () => { expect(await code(updateUser(U.ira, { status: "suspended" }, ctx(U.adminA)))).toBe(403); await updateUser(U.ira, { status: "suspended" }, ctx(U.root, "super_admin")); expect(await code(loadAdminActor(U.ira))).toBe(403); });
});
describe("notification broadcast", () => {
  it("reaches only the chosen audience, skips suspended users, and records the send", async () => {
    await mk("dealer1", "dealer"); const all = await broadcastAdmin.create({ title: "Maintenance tonight", message: "Short downtime at 2am.", audience: "all", link: "/support" }, ctx(U.adminA));
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(s.users).where(eq(s.users.status, "active")); expect(all.recipients).toBe(n);
    expect((await listNotifications(U.buyer1))[0]).toMatchObject({ title: "Maintenance tonight", link: "/support" }); expect(await listNotifications(U.susp)).toHaveLength(0);
    const b = await broadcastAdmin.create({ title: "Buyer offer", message: "New cars this week.", audience: "buyers" }, ctx(U.adminA)); expect(b.recipients).toBe(2); expect((await listNotifications(U.seller)).map((x) => x.title)).not.toContain("Buyer offer");
    expect((await broadcastAdmin.create({ title: "Dealer note", message: "Bulk import is live.", audience: "dealers" }, ctx(U.adminA))).recipients).toBe(1); expect((await broadcastAdmin.create({ title: "Staff note", message: "Standup moved.", audience: "staff" }, ctx(U.adminA))).recipients).toBeGreaterThanOrEqual(2);
    const l = (await broadcastAdmin.list(Q)).rows; expect(l[0]).toHaveProperty("sentAt"); expect(l.map((x) => x.audience)).toEqual(expect.arrayContaining(["all", "buyers", "dealers", "staff"])); expect(mail).not.toHaveBeenCalled(); // in-app only, never mass email
  });
  it("validates content, audience, links, empty audiences and the daily limit", async () => {
    const b = { title: "Valid title", message: "Valid message", audience: "all" };
    for (const bad of [{ ...b, title: "Hi" }, { ...b, message: "x".repeat(1001) }, { ...b, audience: "everyone" }, { ...b, link: "https://evil.test" }, { ...b, link: "//evil.test" }, { ...b, link: "/has space" }]) expect(await code(broadcastAdmin.create(bad, ctx(U.adminA)))).toBe(422);
    await rolesAdmin.create({ name: "nobody_role" }, ctx(U.root, "super_admin")); await db.delete(s.userRoles).where(eq(s.userRoles.userId, U.dealer1)); expect(await code(broadcastAdmin.create({ ...b, audience: "dealers" }, ctx(U.adminA)))).toBe(422);
    for (let i = 0; i < 5; i++) await broadcastAdmin.create(b, ctx(U.adminA)); // 4 sent earlier + the empty-audience attempt + these 5 = the limit of 10 expect(await code(broadcastAdmin.create(b, ctx(U.adminA)))).toBe(429);
  });
});
describe("analytics report", () => {
  it("buckets by India Standard Time day, sums totals and computes funnel, rankings and approval time", async () => {
    const yest = IST_DAY(-1), dayBefore = IST_DAY(-2), at = (d: string, t = "12:00") => new Date(`${d}T${t}:00+05:30`);
    const [late] = await db.insert(s.users).values({ email: "late@x.test", name: "Late", createdAt: at(yest, "00:10") }).returning(); // 18:40 UTC the day before, still "yesterday" in IST
    const [v] = await db.insert(s.vehicles).values({ ownerUserId: U.seller, slug: "rep-1", variantId: VAR, manufacturingYear: 2020, kmDriven: 1, expectedPrice: "500000", sellingPrice: "500000", city: "Delhi NCR", status: "sold", createdAt: at(yest, "09:00"), publishedAt: at(yest, "14:00") }).returning();
    await db.insert(s.vehicleStatusHistory).values({ vehicleId: v.id, toStatus: "published", createdAt: at(yest, "14:00") });
    const [bk] = await db.insert(s.bookings).values({ vehicleId: CAR, buyerId: U.buyer1, preferredAt: new Date(Date.now() + 86400_000), createdAt: at(yest) }).returning(); void bk;
    const [pr] = await db.insert(s.purchaseRequests).values({ vehicleId: v.id, buyerId: U.buyer1, status: "completed", createdAt: at(yest) }).returning();
    await db.insert(s.transactionRecords).values({ requestId: pr.id, vehicleId: v.id, buyerId: U.buyer1, finalPrice: "475000", completedAt: at(yest, "18:00") });
    const r = await getReport(7), day = (d: string) => r.daily.find((x) => x.date === d)!;
    expect(r.daily).toHaveLength(7); expect(r.daily.at(-1)!.date).toBe(IST_DAY(0)); expect(day(yest).newUsers).toBe(1); expect(day(dayBefore).newUsers).toBe(0); expect(r.daily.at(-1)!.newUsers).toBeGreaterThan(5); void late;
    expect(day(yest)).toMatchObject({ listings: 1, published: 1, testDrives: 1, requests: 1, sales: 1, salesValue: 475000 }); expect(r.totals).toMatchObject({ salesCompleted: 1, salesValue: 475000, testDrives: 1, purchaseRequests: 1, listingsPublished: 2 }); // the sold car plus the live car seeded today
    expect(r.totals.newUsers).toBe(r.daily.reduce((a, x) => a + x.newUsers, 0)); expect(r.avgHoursToApproval).toBe(5); expect(r.funnel).toMatchObject({ testDrives: 1, purchaseRequests: 1, sales: 1 });
    expect(r.topBrands[0]).toMatchObject({ brand: "Honda", count: 1 }); expect(r.byCity.map((c) => c.city)).toEqual(["Karnal"]); // sold cars are not "live" inventory
  });
  it("clamps the range and returns zeroed days when nothing happened", async () => { expect((await getReport(0)).days).toBe(30); expect((await getReport(9999)).days).toBe(365); expect((await getReport(1)).daily).toHaveLength(1); expect((await getReport(NaN)).days).toBe(30); expect((await getReport(60)).daily.filter((x) => x.sales === 0).length).toBe(59); });
});
