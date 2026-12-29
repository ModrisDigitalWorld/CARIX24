import { describe, it, expect } from "vitest";
import { validateEnv } from "@/lib/env";
const dev = { DATABASE_URL: "postgres://u:p@localhost:5432/db", JWT_SECRET: "x".repeat(32) };
const prod = { ...dev, NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "https://carix24.example", ADMIN_ORIGIN: "https://admin.carix24.example", CLOUDINARY_CLOUD_NAME: "c", CLOUDINARY_API_KEY: "k", CLOUDINARY_API_SECRET: "s", SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "role", RESEND_API_KEY: "r", RESEND_FROM: "Carix24 <a@b.co>", MSG91_AUTH_KEY: "m", MSG91_TEMPLATE_ID: "t" };
describe("validateEnv", () => {
  it("accepts a minimal development setup", () => expect(validateEnv(dev, false)).toEqual({ ok: true, errors: [] }));
  it("accepts a complete production setup", () => expect(validateEnv(prod).ok).toBe(true));
  it("rejects a short JWT secret and a non-postgres URL", () => { const r = validateEnv({ ...dev, JWT_SECRET: "short", DATABASE_URL: "mysql://x" }, false); expect(r.ok).toBe(false); expect(r.errors.join(" ")).toMatch(/JWT_SECRET/); expect(r.errors.join(" ")).toMatch(/DATABASE_URL/); });
  it("lists every missing production variable by name", () => { const { RESEND_API_KEY, CLOUDINARY_API_SECRET, ...rest } = prod; const r = validateEnv(rest); expect(r.ok).toBe(false); expect(r.errors.join(" ")).toMatch(/RESEND_API_KEY/); expect(r.errors.join(" ")).toMatch(/CLOUDINARY_API_SECRET/); });
  it("requires https URLs in production", () => { expect(validateEnv({ ...prod, NEXT_PUBLIC_SITE_URL: "http://carix24.example" }).ok).toBe(false); expect(validateEnv({ ...prod, ADMIN_ORIGIN: "http://localhost:5174" }).ok).toBe(false); });
  it("allows http URLs only with the explicit test-only switch", () => { const http = { ...prod, NEXT_PUBLIC_SITE_URL: "http://localhost:3100", ADMIN_ORIGIN: "http://localhost:5174" }; expect(validateEnv(http).ok).toBe(false); expect(validateEnv({ ...http, ALLOW_INSECURE_URLS: "1" }).ok).toBe(true); expect(validateEnv({ ...http, ALLOW_INSECURE_URLS: "true" }).ok).toBe(false); expect(validateEnv({ ...prod, ALLOW_INSECURE_URLS: "1", RESEND_API_KEY: "" }).ok).toBe(false); });
  it("never echoes secret values in its messages", () => { const secret = "super-secret-value-123"; const r = validateEnv({ ...prod, JWT_SECRET: "tiny", RESEND_API_KEY: "", SUPABASE_SERVICE_ROLE_KEY: secret, NEXT_PUBLIC_SITE_URL: secret }); expect(JSON.stringify(r)).not.toContain(secret); expect(JSON.stringify(r)).not.toContain("tiny"); });
});
