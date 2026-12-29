import { describe, it, expect } from "vitest";
import { registerBody, otpBody } from "@/modules/auth/auth.validation";
import { safeNext, homeFor } from "@/lib/redirect";
import { hashOtp, newOtp, otpMatches } from "@/modules/auth/otp";
const ok = { name: "Asha Verma", email: "Asha@Example.com", phone: "9876543210", password: "Sup3rSecret99", role: "buyer" };
describe("registerBody", () => {
  it("accepts a valid buyer and lowercases email", () => expect(registerBody.parse(ok).email).toBe("asha@example.com"));
  it("rejects bad phones", () => { for (const p of ["1234567890", "98765", "98765432101", "abcdefghij"]) expect(registerBody.safeParse({ ...ok, phone: p }).success).toBe(false); });
  it("enforces password rules", () => { for (const p of ["short1", "onlyletterspassword", "1234567890123"]) expect(registerBody.safeParse({ ...ok, password: p }).success).toBe(false); });
  it("blocks self-registering as admin", () => { expect(registerBody.safeParse({ ...ok, role: "admin" }).success).toBe(false); expect(registerBody.safeParse({ ...ok, role: "super_admin" }).success).toBe(false); });
  it("requires a dealership name for dealers", () => { expect(registerBody.safeParse({ ...ok, role: "dealer" }).success).toBe(false); expect(registerBody.safeParse({ ...ok, role: "dealer", businessName: "Karnal Motors" }).success).toBe(true); });
});
describe("otp", () => {
  it("generates 6 digits", () => { for (let i = 0; i < 200; i++) expect(newOtp()).toMatch(/^\d{6}$/); });
  it("accepts only the right code for the right user", () => {
    const h = hashOtp("123456", "u1", "s".repeat(32));
    expect(otpMatches("123456", "u1", "s".repeat(32), h)).toBe(true); expect(otpMatches("123457", "u1", "s".repeat(32), h)).toBe(false);
    expect(otpMatches("123456", "u2", "s".repeat(32), h)).toBe(false); expect(otpMatches("123456", "u1", "x".repeat(32), h)).toBe(false);
  });
  it("validates format", () => { expect(otpBody.safeParse({ code: "12345" }).success).toBe(false); expect(otpBody.safeParse({ code: "12345a" }).success).toBe(false); expect(otpBody.safeParse({ code: "123456" }).success).toBe(true); });
});
describe("safeNext (open-redirect guard)", () => {
  it("allows same-site paths", () => { expect(safeNext("/dashboard")).toBe("/dashboard"); expect(safeNext("/buy-cars?fuel=petrol&page=2")).toBe("/buy-cars?fuel=petrol&page=2"); });
  it("blocks external and tricky targets", () => { for (const n of ["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "evil.com", "/a b"]) expect(safeNext(n, "/x")).toBe("/x"); });
  it("falls back when empty", () => { expect(safeNext(undefined, "/home")).toBe("/home"); expect(safeNext("", "/home")).toBe("/home"); });
});
describe("homeFor", () => it("routes by role", () => { expect(homeFor("seller")).toBe("/seller/dashboard"); expect(homeFor("dealer")).toBe("/dealer/dashboard"); expect(homeFor("buyer")).toBe("/dashboard"); }));
