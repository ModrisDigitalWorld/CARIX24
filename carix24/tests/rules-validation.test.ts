import { describe, it, expect } from "vitest";
import { canTransition } from "@/modules/vehicles/vehicles.rules";
import { adminStatusBody, adminListQuery } from "@/modules/vehicles/vehicles.validation";
import { loginBody } from "@/modules/auth/auth.validation";
describe("vehicle status workflow", () => {
  it("allows the approval path", () => { expect(canTransition("pending", "published")).toBe(true); expect(canTransition("under_review", "correction_requested")).toBe(true); expect(canTransition("published", "sold")).toBe(true); });
  it("blocks invalid moves", () => { expect(canTransition("sold", "published")).toBe(false); expect(canTransition("draft", "published")).toBe(false); expect(canTransition("rejected", "published")).toBe(false); expect(canTransition("published", "rejected")).toBe(false); });
});
describe("admin validation", () => {
  it("rejects statuses admins may not set", () => { expect(adminStatusBody.safeParse({ status: "draft" }).success).toBe(false); expect(adminStatusBody.safeParse({ status: "published" }).success).toBe(true); });
  it("caps page size", () => expect(adminListQuery.safeParse({ pageSize: "500" }).success).toBe(false));
  it("coerces list defaults", () => expect(adminListQuery.parse({})).toMatchObject({ page: 1, pageSize: 20 }));
});
describe("login validation", () => {
  it("lowercases email", () => expect(loginBody.parse({ email: " Admin@Carix24.COM ", password: "longenough1" }).email).toBe("admin@carix24.com"));
  it("rejects bad input", () => { expect(loginBody.safeParse({ email: "nope", password: "longenough1" }).success).toBe(false); expect(loginBody.safeParse({ email: "a@b.co", password: "short" }).success).toBe(false); });
});
