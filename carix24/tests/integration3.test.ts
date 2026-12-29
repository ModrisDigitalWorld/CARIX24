// import { describe, it, expect, beforeAll, beforeEach, vi } from "vitest";
// vi.mock("server-only", () => ({}));
// vi.mock("@/lib/db", async () => ({ db: await (await import("./helpers/db")).makeDb() }));
// vi.mock("@/lib/cloudinary", () => ({ verifyUploaded: vi.fn(async (id: string) => ({ url: `https://res.test/${id}.jpg` })), destroyImage: vi.fn(async () => {}), photoUploadSignature: vi.fn() }));
// vi.mock("@/lib/email", () => ({ sendEmail: vi.fn(async () => true) }));

// import { and, eq } from "drizzle-orm";
// import { db } from "@/lib/db";
// import * as s from "@/db/schema";
// import { HttpError } from "@/lib/api";
// import { sendEmail } from "@/lib/email";
// import * as sell from "@/modules/sell/sell.service";
// import { updateStatus } from "@/modules/vehicles/vehicles.service";
// import { createBooking } from "@/modules/bookings/bookings.service";
// import { createPurchaseRequest } from "@/modules/purchase-requests/purchase.service";
// import { updateBooking } from "@/modules/admin/bookings.admin";
// import { updatePurchase } from "@/modules/admin/purchases.admin";
// import { ticketsAdmin } from "@/modules/admin/support.admin";
// import { listNotifications, markAllRead, markRead, staffWith, unreadCount } from "@/modules/notifications/notifications.service";
// import { closeTicket, createTicket, getTicket, listTickets, replyToTicket } from "@/modules/support/support.service";

// const mail = vi.mocked(sendEmail);
// const U: Record<string, string> = {}, ctx = (id: string, role = "admin") => ({ actor: { id, role, permissions: [] as string[] }, ip: "1.1.1.1" });
// const code = async (p: Promise<unknown>) => { try { await p; } catch (e) { return e instanceof HttpError ? e.status : (e as { issues?: unknown[] }).issues ? 422 : 500; } return 0; };
// const day = (n: number) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10);
// const notes = (uid: string) => listNotifications(uid);
// const titles = async (uid: string) => (await notes(uid)).map((n) => n.title);
// const sent = () => mail.mock.calls.map((c) => c[0]);
// let VAR: string, MODEL: string, BRAND: string;

// async function mk(key: string, role: string, extra: Partial<typeof s.users.$inferInsert> = {}) {
//   const [u] = await db.insert(s.users).values({ email: `${key}@x.test`, name: key, status: "active", emailVerifiedAt: new Date(), ...extra }).returning(); U[key] = u.id;
//   const [r] = await db.select().from(s.roles).where(eq(s.roles.name, role)); await db.insert(s.userRoles).values({ userId: u.id, roleId: r.id });
// }
// async function listing(owner: string) {
//   const d = await sell.createDraft(owner);
//   await sell.saveDraft(owner, d.id, { brandId: BRAND, modelId: MODEL, variantId: VAR, manufacturingYear: 2020, registrationYear: 2020, registrationNumber: "HR05AB1234", kmDriven: 1000, ownershipCount: 1, colour: "white", insuranceType: "none", expectedPrice: 500000, city: "Karnal" });
//   for (const c of ["front", "rear", "left", "right", "interior", "dashboard"]) await sell.addPhoto(owner, d.id, c, `carix24/vehicles/${d.vehicleId}/${c}/i`);
//   await sell.addDocument(owner, d.id, { kind: "rc", path: `${d.vehicleId}/rc.pdf`, mime: "application/pdf", size: 10 }); return sell.submitDraft(owner, d.id);
// }
// const publish = async (owner: string) => { const r = await listing(owner); await updateStatus(r.id, "published", U.adminA); mail.mockClear(); return r; };

// beforeAll(async () => {
//   await db.insert(s.roles).values(["super_admin", "admin", "staff", "buyer", "seller"].map((name) => ({ name })));
//   const perms = await db.insert(s.permissions).values(["vehicles.approve", "bookings.update", "purchases.update", "support.manage"].map((key) => ({ key }))).returning();
//   const role = async (n: string) => (await db.select().from(s.roles).where(eq(s.roles.name, n)))[0].id;
//   const adminRole = await role("admin"), staffRole = await role("staff");
//   await db.insert(s.rolePermissions).values(perms.map((p) => ({ roleId: adminRole, permissionId: p.id })));
//   await db.insert(s.rolePermissions).values({ roleId: staffRole, permissionId: perms.find((p) => p.key === "bookings.update")!.id });
//   await mk("root", "super_admin"); await mk("adminA", "admin"); await mk("staffB", "staff"); await mk("seller", "seller"); await mk("buyer1", "buyer"); await mk("buyer2", "buyer"); await mk("buyer3", "buyer"); await mk("badAdmin", "admin", { status: "suspended" });
//   const [b] = await db.insert(s.brands).values({ name: "Honda", slug: "honda" }).returning(); BRAND = b.id;
//   const [m] = await db.insert(s.carModels).values({ brandId: b.id, name: "City", slug: "city", bodyType: "sedan" }).returning(); MODEL = m.id;
//   const [v] = await db.insert(s.carVariants).values({ modelId: m.id, name: "VX", fuelType: "petrol", transmission: "automatic" }).returning(); VAR = v.id;
// });
// beforeEach(() => mail.mockClear());

// describe("recipients", () => {
//   it("staffWith returns active staff holding the permission, plus super admins", async () => {
//     expect((await staffWith(db, "vehicles.approve")).sort()).toEqual([U.root, U.adminA].sort()); expect((await staffWith(db, "bookings.update")).sort()).toEqual([U.root, U.adminA, U.staffB].sort()); expect(await staffWith(db, "nope.nothing")).toEqual([U.root]);
//   });
// });
// describe("listing review notifications", () => {
//   it("notifies reviewers (not other staff or suspended accounts) when a car is submitted", async () => {
//     await listing(U.seller); expect(await titles(U.root)).toContain("New listing to review"); expect(await titles(U.adminA)).toContain("New listing to review"); expect(await titles(U.staffB)).not.toContain("New listing to review"); expect(await titles(U.badAdmin)).toEqual([]);
//   });
//   it("tells the owner about each decision and emails only the important ones", async () => {
//     const a = await listing(U.seller); await updateStatus(a.id, "under_review", U.adminA); await vi.waitFor(() => expect(sent()).toHaveLength(0));
//     await updateStatus(a.id, "published", U.adminA, "Great car"); await vi.waitFor(() => expect(sent()).toHaveLength(1));
//     expect(sent()[0]).toMatchObject({ to: "seller@x.test", subject: "Your listing is live" }); const pub = (await notes(U.seller)).find((n) => n.title === "Your listing is live")!; expect(pub.link).toMatch(/^\/cars\//); expect(pub.body).toContain("Great car");
//     const b = await listing(U.seller); await updateStatus(b.id, "rejected", U.adminA, "Photos are blurry"); await vi.waitFor(() => expect(sent().some((m) => m.subject === "Your listing was not approved")).toBe(true));
//     expect(sent().find((m) => m.subject === "Your listing was not approved")!.text).toContain("Photos are blurry");
//   });
//   it("does not notify or email when the transition is invalid (nothing is half-done)", async () => {
//     const a = await listing(U.seller); const before = (await notes(U.seller)).length; await expect(updateStatus(a.id, "sold", U.adminA)).rejects.toThrow(); expect((await notes(U.seller)).length).toBe(before); expect(sent()).toHaveLength(0);
//   });
//   it("an email failure never breaks the workflow", async () => {
//     const err = vi.spyOn(console, "error").mockImplementation(() => {}); mail.mockRejectedValueOnce(new Error("Resend down"));
//     const a = await listing(U.seller); await expect(updateStatus(a.id, "published", U.adminA)).resolves.toBeTruthy(); await vi.waitFor(() => expect(err).toHaveBeenCalled());
//     expect((await db.select().from(s.vehicles).where(eq(s.vehicles.id, a.id)))[0].status).toBe("published"); err.mockRestore();
//   });
// });
// describe("booking and purchase notifications", () => {
//   it("staff hear about new requests; buyers hear about decisions", async () => {
//     const car = await publish(U.seller);
//     const b = await createBooking(U.buyer1, { vehicleId: car.id, date: day(3), slot: 10 }); expect(await titles(U.staffB)).toContain("New test-drive request"); expect(await titles(U.adminA)).toContain("New test-drive request");
//     await updateBooking(b.id, { status: "confirmed" }, ctx(U.adminA)); await vi.waitFor(() => expect(sent().some((m) => m.to === "buyer1@x.test" && m.subject === "Test drive confirmed")).toBe(true));
//     await updateBooking(b.id, { preferredAt: new Date(Date.now() + 6 * 86400_000).toISOString(), note: "Seller busy" }, ctx(U.adminA));
//     const re = (await notes(U.buyer1)).find((n) => n.title === "Test drive rescheduled")!; expect(re.body).toMatch(/New time:.*IST/); expect(re.body).toContain("Seller busy"); expect(re.link).toBe("/dashboard/bookings");
//     const p = await createPurchaseRequest(U.buyer1, { vehicleId: car.id }); expect(await titles(U.adminA)).toContain("New purchase request"); expect(await titles(U.staffB)).not.toContain("New purchase request");
//   });
//   it("completing a sale notifies the winner and every competing buyer, and rolls back cleanly on failure", async () => {
//     const car = await publish(U.seller), p1 = await createPurchaseRequest(U.buyer2, { vehicleId: car.id }), p2 = await createPurchaseRequest(U.buyer3, { vehicleId: car.id });
//     await updatePurchase(p1.id, { status: "in_progress" }, ctx(U.adminA)); mail.mockClear(); await updatePurchase(p1.id, { status: "completed", finalPrice: 480000 }, ctx(U.adminA));
//     expect(await titles(U.buyer2)).toContain("Purchase completed"); expect(await titles(U.buyer3)).toContain("This car has been sold"); await vi.waitFor(() => expect(sent().map((m) => m.to).sort()).toEqual(["buyer2@x.test", "buyer3@x.test"]));
//     const car2 = await publish(U.seller), p3 = await createPurchaseRequest(U.buyer2, { vehicleId: car2.id }); await updatePurchase(p3.id, { status: "in_progress" }, ctx(U.adminA)); await db.update(s.vehicles).set({ status: "inactive" }).where(eq(s.vehicles.id, car2.id));
//     const n = (await notes(U.buyer2)).length; mail.mockClear(); expect(await code(updatePurchase(p3.id, { status: "completed" }, ctx(U.adminA)))).toBe(409); expect((await notes(U.buyer2)).length).toBe(n); expect(sent()).toHaveLength(0);
//   });
// });
// describe("notification inbox", () => {
//   it("counts unread, marks one or all read, and never touches other users' items", async () => {
//     const mine = await notes(U.seller), unread = await unreadCount(U.seller); expect(unread).toBeGreaterThan(1);
//     await markRead(U.buyer1, mine[0].id); expect(await unreadCount(U.seller)).toBe(unread); await markRead(U.seller, mine[0].id); expect(await unreadCount(U.seller)).toBe(unread - 1);
//     const other = await unreadCount(U.buyer1); await markAllRead(U.seller); expect(await unreadCount(U.seller)).toBe(0); expect(await unreadCount(U.buyer1)).toBe(other);
//   });
// });
// describe("support tickets", () => {
//   const sup = ticketsAdmin("support"), comp = ticketsAdmin("complaint");
//   it("opens a ticket, notifies support staff, and keeps it private to its owner", async () => {
//     const t = await createTicket(U.buyer1, { subject: "Where is my refund?", category: "purchase", message: "Please advise" });
//     expect(await titles(U.adminA)).toContain("New support ticket"); expect(await titles(U.staffB)).not.toContain("New support ticket"); expect((await getTicket(U.buyer1, t.id)).messages).toHaveLength(1);
//     expect(await code(getTicket(U.buyer2, t.id))).toBe(404); expect(await code(replyToTicket(U.buyer2, t.id, "hi"))).toBe(404); expect(await code(closeTicket(U.buyer2, t.id))).toBe(404); expect((await listTickets(U.buyer2)).length).toBe(0);
//   });
//   it("validates input", async () => {
//     const { ticketBody } = await import("@/modules/support/support.service"); expect(ticketBody.safeParse({ subject: "ok subject", category: "hax", message: "long enough" }).success).toBe(false); expect(ticketBody.safeParse({ subject: "ok subject", category: "general", message: "x".repeat(2001) }).success).toBe(false);
//   });
//   it("limits how fast one user can open tickets", async () => {
//     await mk("spammer", "buyer"); for (let i = 0; i < 5; i++) await createTicket(U.spammer, { subject: `Question ${i}`, category: "general", message: "hello there" });
//     expect(await code(createTicket(U.spammer, { subject: "One more", category: "general", message: "hello there" }))).toBe(429);
//   });
//   it("staff reply: marks answered, notifies and emails the owner; owner reply reopens; closed tickets reject replies", async () => {
//     const t = await createTicket(U.buyer2, { subject: "Test drive question", category: "booking", message: "Can I bring a mechanic?" });
//     expect((await sup.get(t.id)).userEmail).toBe("buyer2@x.test"); mail.mockClear();
//     await sup.update(t.id, { reply: "Yes, absolutely." }, ctx(U.adminA)); expect((await getTicket(U.buyer2, t.id)).status).toBe("answered"); expect((await getTicket(U.buyer2, t.id)).messages.at(-1)).toMatchObject({ isStaff: true, body: "Yes, absolutely." });
//     expect((await notes(U.buyer2)).find((n) => n.title.includes("replied"))!.link).toBe(`/support/${t.id}`); await vi.waitFor(() => expect(sent()[0]).toMatchObject({ to: "buyer2@x.test" }));
//     await replyToTicket(U.buyer2, t.id, "Thanks!"); expect((await getTicket(U.buyer2, t.id)).status).toBe("open");
//     await sup.update(t.id, { status: "closed" }, ctx(U.adminA)); expect(await code(replyToTicket(U.buyer2, t.id, "more"))).toBe(409);
//   });
//   it("keeps complaints and ordinary tickets in separate admin queues", async () => {
//     const c = await createTicket(U.buyer3, { subject: "Seller was rude", category: "complaint", message: "Details here" }); expect(await titles(U.adminA)).toContain("New complaint");
//     expect((await comp.list({ page: 1, pageSize: 50 } as never)).rows.map((r) => r.id)).toContain(c.id); expect((await sup.list({ page: 1, pageSize: 50 } as never)).rows.map((r) => r.id)).not.toContain(c.id);
//     expect(await code(sup.get(c.id))).toBe(404); expect(await code(sup.update(c.id, { priority: "high" }, ctx(U.adminA)))).toBe(404); await comp.update(c.id, { priority: "high" }, ctx(U.adminA)); expect((await comp.get(c.id)).priority).toBe("high");
//   });
//   it("rejects empty admin updates and unknown values", async () => { const t = (await listTickets(U.buyer1))[0]; expect(await code(sup.update(t.id, {}, ctx(U.adminA)))).toBe(422); expect(await code(sup.update(t.id, { status: "answered" }, ctx(U.adminA)))).toBe(422); });
// });




import { describe, it, expect, beforeAll, beforeEach, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", async () => ({ db: await (await import("./helpers/db")).makeDb() }));
vi.mock("@/lib/cloudinary", () => ({ verifyUploaded: vi.fn(async (id: string) => ({ url: `https://res.test/${id}.jpg` })), destroyImage: vi.fn(async () => {}), photoUploadSignature: vi.fn() }));
vi.mock("@/lib/email", () => ({ sendEmail: vi.fn(async () => true) }));

import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import * as s from "@/db/schema";
import { HttpError } from "@/lib/api";
import { sendEmail } from "@/lib/email";
import * as sell from "@/modules/sell/sell.service";
import { updateStatus } from "@/modules/vehicles/vehicles.service";
import { createBooking } from "@/modules/bookings/bookings.service";
import { createPurchaseRequest } from "@/modules/purchase-requests/purchase.service";
import { updateBooking } from "@/modules/admin/bookings.admin";
import { updatePurchase } from "@/modules/admin/purchases.admin";
import { ticketsAdmin } from "@/modules/admin/support.admin";
import { listNotifications, markAllRead, markRead, staffWith, unreadCount } from "@/modules/notifications/notifications.service";
import { closeTicket, createTicket, getTicket, listTickets, replyToTicket } from "@/modules/support/support.service";

const mail = vi.mocked(sendEmail);
const U: Record<string, string> = {}, ctx = (id: string, role = "admin") => ({ actor: { id, role, permissions: [] as string[] }, ip: "1.1.1.1" });
const code = async (p: Promise<unknown>) => { try { await p; } catch (e) { return e instanceof HttpError ? e.status : (e as { issues?: unknown[] }).issues ? 422 : 500; } return 0; };
const day = (n: number) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10);
const notes = (uid: string) => listNotifications(uid);
const titles = async (uid: string) => (await notes(uid)).map((n) => n.title);
const sent = () => mail.mock.calls.map((c) => c[0]);
let VAR: string, MODEL: string, BRAND: string;

async function mk(key: string, role: string, extra: Partial<typeof s.users.$inferInsert> = {}) {
  const [u] = await db.insert(s.users).values({ email: `${key}@x.test`, name: key, status: "active", emailVerifiedAt: new Date(), ...extra }).returning(); U[key] = u.id;
  const [r] = await db.select().from(s.roles).where(eq(s.roles.name, role)); await db.insert(s.userRoles).values({ userId: u.id, roleId: r.id });
}
async function listing(owner: string) {
  const d = await sell.createDraft(owner);
  await sell.saveDraft(owner, d.id, { brandId: BRAND, modelId: MODEL, variantId: VAR, manufacturingYear: 2020, registrationYear: 2020, registrationNumber: "HR05AB1234", kmDriven: 1000, ownershipCount: 1, colour: "white", insuranceType: "none", expectedPrice: 500000, city: "Karnal" });
  for (const c of ["front", "rear", "left", "right", "interior", "dashboard"]) await sell.addPhoto(owner, d.id, c, `carix24/vehicles/${d.vehicleId}/${c}/i`);
  await sell.addDocument(owner, d.id, { kind: "rc", path: `${d.vehicleId}/rc.pdf`, mime: "application/pdf", size: 10 }); return sell.submitDraft(owner, d.id);
}
const publish = async (owner: string) => { const r = await listing(owner); await updateStatus(r.id, "published", U.adminA); mail.mockClear(); return r; };

beforeAll(async () => {
  await db.insert(s.roles).values(["super_admin", "admin", "staff", "buyer", "seller"].map((name) => ({ name })));
  const perms = await db.insert(s.permissions).values(["vehicles.approve", "bookings.update", "purchases.update", "support.manage"].map((key) => ({ key }))).returning();
  const role = async (n: string) => (await db.select().from(s.roles).where(eq(s.roles.name, n)))[0].id;
  const adminRole = await role("admin"), staffRole = await role("staff");
  await db.insert(s.rolePermissions).values(perms.map((p) => ({ roleId: adminRole, permissionId: p.id })));
  await db.insert(s.rolePermissions).values({ roleId: staffRole, permissionId: perms.find((p) => p.key === "bookings.update")!.id });
  await mk("root", "super_admin"); await mk("adminA", "admin"); await mk("staffB", "staff"); await mk("seller", "seller"); await mk("buyer1", "buyer"); await mk("buyer2", "buyer"); await mk("buyer3", "buyer"); await mk("badAdmin", "admin", { status: "suspended" });
  const [b] = await db.insert(s.brands).values({ name: "Honda", slug: "honda" }).returning(); BRAND = b.id;
  const [m] = await db.insert(s.carModels).values({ brandId: b.id, name: "City", slug: "city", bodyType: "sedan" }).returning(); MODEL = m.id;
  const [v] = await db.insert(s.carVariants).values({ modelId: m.id, name: "VX", fuelType: "petrol", transmission: "automatic" }).returning(); VAR = v.id;
});
beforeEach(() => mail.mockClear());

describe("recipients", () => {
  it("staffWith returns active staff holding the permission, plus super admins", async () => {
    expect((await staffWith(db, "vehicles.approve")).sort()).toEqual([U.root, U.adminA].sort()); expect((await staffWith(db, "bookings.update")).sort()).toEqual([U.root, U.adminA, U.staffB].sort()); expect(await staffWith(db, "nope.nothing")).toEqual([U.root]);
  });
});
describe("listing review notifications", () => {
  it("notifies reviewers (not other staff or suspended accounts) when a car is submitted", async () => {
    await listing(U.seller); expect(await titles(U.root)).toContain("New listing to review"); expect(await titles(U.adminA)).toContain("New listing to review"); expect(await titles(U.staffB)).not.toContain("New listing to review"); expect(await titles(U.badAdmin)).toEqual([]);
  });
  it("tells the owner about each decision and emails only the important ones", async () => {
    const a = await listing(U.seller); await updateStatus(a.id, "under_review", U.adminA); await vi.waitFor(() => expect(sent()).toHaveLength(0));
    await updateStatus(a.id, "published", U.adminA, "Great car"); await vi.waitFor(() => expect(sent()).toHaveLength(1));
    expect(sent()[0]).toMatchObject({ to: "seller@x.test", subject: "Your listing is live" }); const pub = (await notes(U.seller)).find((n) => n.title === "Your listing is live")!; expect(pub.link).toMatch(/^\/cars\//); expect(pub.body).toContain("Great car");
    const b = await listing(U.seller); await updateStatus(b.id, "rejected", U.adminA, "Photos are blurry"); await vi.waitFor(() => expect(sent().some((m) => m.subject === "Your listing was not approved")).toBe(true));
    expect(sent().find((m) => m.subject === "Your listing was not approved")!.text).toContain("Photos are blurry");
  });
  it("does not notify or email when the transition is invalid (nothing is half-done)", async () => {
    const a = await listing(U.seller); const before = (await notes(U.seller)).length; await expect(updateStatus(a.id, "sold", U.adminA)).rejects.toThrow(); expect((await notes(U.seller)).length).toBe(before); expect(sent()).toHaveLength(0);
  });
  it("an email failure never breaks the workflow", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {}); mail.mockRejectedValueOnce(new Error("Resend down"));
    const a = await listing(U.seller); await expect(updateStatus(a.id, "published", U.adminA)).resolves.toBeTruthy(); await vi.waitFor(() => expect(err).toHaveBeenCalled());
    expect((await db.select().from(s.vehicles).where(eq(s.vehicles.id, a.id)))[0].status).toBe("published"); err.mockRestore();
  });
});
describe("booking and purchase notifications", () => {
  it("staff hear about new requests; buyers hear about decisions", async () => {
    const car = await publish(U.seller);
    const b = await createBooking(U.buyer1, { vehicleId: car.id, date: day(3), slot: 10 }); expect(await titles(U.staffB)).toContain("New test-drive request"); expect(await titles(U.adminA)).toContain("New test-drive request");
    await updateBooking(b.id, { status: "confirmed" }, ctx(U.adminA)); await vi.waitFor(() => expect(sent().some((m) => m.to === "buyer1@x.test" && m.subject === "Test drive confirmed")).toBe(true));
    await updateBooking(b.id, { preferredAt: new Date(Date.now() + 6 * 86400_000).toISOString(), note: "Seller busy" }, ctx(U.adminA));
    const re = (await notes(U.buyer1)).find((n) => n.title === "Test drive rescheduled")!; expect(re.body).toMatch(/New time:.*IST/); expect(re.body).toContain("Seller busy"); expect(re.link).toBe("/dashboard/bookings");
    const p = await createPurchaseRequest(U.buyer1, { vehicleId: car.id, note: undefined }); expect(await titles(U.adminA)).toContain("New purchase request"); expect(await titles(U.staffB)).not.toContain("New purchase request");
  });
  it("completing a sale notifies the winner and every competing buyer, and rolls back cleanly on failure", async () => {
    const car = await publish(U.seller), p1 = await createPurchaseRequest(U.buyer2, { vehicleId: car.id, note: undefined }), p2 = await createPurchaseRequest(U.buyer3, { vehicleId: car.id, note: undefined });
    await updatePurchase(p1.id, { status: "in_progress" }, ctx(U.adminA)); mail.mockClear(); await updatePurchase(p1.id, { status: "completed", finalPrice: 480000 }, ctx(U.adminA));
    expect(await titles(U.buyer2)).toContain("Purchase completed"); expect(await titles(U.buyer3)).toContain("This car has been sold"); await vi.waitFor(() => expect(sent().map((m) => m.to).sort()).toEqual(["buyer2@x.test", "buyer3@x.test"]));
    const car2 = await publish(U.seller), p3 = await createPurchaseRequest(U.buyer2, { vehicleId: car2.id, note: undefined }); await updatePurchase(p3.id, { status: "in_progress" }, ctx(U.adminA)); await db.update(s.vehicles).set({ status: "inactive" }).where(eq(s.vehicles.id, car2.id));
    const n = (await notes(U.buyer2)).length; mail.mockClear(); expect(await code(updatePurchase(p3.id, { status: "completed" }, ctx(U.adminA)))).toBe(409); expect((await notes(U.buyer2)).length).toBe(n); expect(sent()).toHaveLength(0);
  });
});
describe("notification inbox", () => {
  it("counts unread, marks one or all read, and never touches other users' items", async () => {
    const mine = await notes(U.seller), unread = await unreadCount(U.seller); expect(unread).toBeGreaterThan(1);
    await markRead(U.buyer1, mine[0].id); expect(await unreadCount(U.seller)).toBe(unread); await markRead(U.seller, mine[0].id); expect(await unreadCount(U.seller)).toBe(unread - 1);
    const other = await unreadCount(U.buyer1); await markAllRead(U.seller); expect(await unreadCount(U.seller)).toBe(0); expect(await unreadCount(U.buyer1)).toBe(other);
  });
});
describe("support tickets", () => {
  const sup = ticketsAdmin("support"), comp = ticketsAdmin("complaint");
  it("opens a ticket, notifies support staff, and keeps it private to its owner", async () => {
    const t = await createTicket(U.buyer1, { subject: "Where is my refund?", category: "purchase", message: "Please advise" });
    expect(await titles(U.adminA)).toContain("New support ticket"); expect(await titles(U.staffB)).not.toContain("New support ticket"); expect((await getTicket(U.buyer1, t.id)).messages).toHaveLength(1);
    expect(await code(getTicket(U.buyer2, t.id))).toBe(404); expect(await code(replyToTicket(U.buyer2, t.id, "hi"))).toBe(404); expect(await code(closeTicket(U.buyer2, t.id))).toBe(404); expect((await listTickets(U.buyer2)).length).toBe(0);
  });
  it("validates input", async () => {
    const { ticketBody } = await import("@/modules/support/support.service"); expect(ticketBody.safeParse({ subject: "ok subject", category: "hax", message: "long enough" }).success).toBe(false); expect(ticketBody.safeParse({ subject: "ok subject", category: "general", message: "x".repeat(2001) }).success).toBe(false);
  });
  it("limits how fast one user can open tickets", async () => {
    await mk("spammer", "buyer"); for (let i = 0; i < 5; i++) await createTicket(U.spammer, { subject: `Question ${i}`, category: "general", message: "hello there" });
    expect(await code(createTicket(U.spammer, { subject: "One more", category: "general", message: "hello there" }))).toBe(429);
  });
  it("staff reply: marks answered, notifies and emails the owner; owner reply reopens; closed tickets reject replies", async () => {
    const t = await createTicket(U.buyer2, { subject: "Test drive question", category: "booking", message: "Can I bring a mechanic?" });
    expect((await sup.get(t.id)).userEmail).toBe("buyer2@x.test"); mail.mockClear();
    await sup.update(t.id, { reply: "Yes, absolutely." }, ctx(U.adminA)); expect((await getTicket(U.buyer2, t.id)).status).toBe("answered"); expect((await getTicket(U.buyer2, t.id)).messages.at(-1)).toMatchObject({ isStaff: true, body: "Yes, absolutely." });
    expect((await notes(U.buyer2)).find((n) => n.title.includes("replied"))!.link).toBe(`/support/${t.id}`); await vi.waitFor(() => expect(sent()[0]).toMatchObject({ to: "buyer2@x.test" }));
    await replyToTicket(U.buyer2, t.id, "Thanks!"); expect((await getTicket(U.buyer2, t.id)).status).toBe("open");
    await sup.update(t.id, { status: "closed" }, ctx(U.adminA)); expect(await code(replyToTicket(U.buyer2, t.id, "more"))).toBe(409);
  });
  it("keeps complaints and ordinary tickets in separate admin queues", async () => {
    const c = await createTicket(U.buyer3, { subject: "Seller was rude", category: "complaint", message: "Details here" }); expect(await titles(U.adminA)).toContain("New complaint");
    expect((await comp.list({ page: 1, pageSize: 50 } as never)).rows.map((r) => r.id)).toContain(c.id); expect((await sup.list({ page: 1, pageSize: 50 } as never)).rows.map((r) => r.id)).not.toContain(c.id);
    expect(await code(sup.get(c.id))).toBe(404); expect(await code(sup.update(c.id, { priority: "high" }, ctx(U.adminA)))).toBe(404); await comp.update(c.id, { priority: "high" }, ctx(U.adminA)); expect((await comp.get(c.id)).priority).toBe("high");
  });
  it("rejects empty admin updates and unknown values", async () => { const t = (await listTickets(U.buyer1))[0]; expect(await code(sup.update(t.id, {}, ctx(U.adminA)))).toBe(422); expect(await code(sup.update(t.id, { status: "answered" }, ctx(U.adminA)))).toBe(422); });
});