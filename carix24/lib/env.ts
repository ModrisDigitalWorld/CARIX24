import { z } from "zod";
const req = (name: string) => z.string({ required_error: `${name} is required` }).min(1, `${name} is required`);
const base = z.object({
  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, "DATABASE_URL must be a postgres:// connection string"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters")
});
/** ALLOW_INSECURE_URLS=1 exists ONLY so end-to-end tests can run the production build on http://localhost. Never set it in a real deployment. */
const httpsUnless = (insecure: boolean, name: string) => z.string().url(`${name} must be a URL`).refine((u) => insecure || u.startsWith("https://"), `${name} must use https in production`);
const production = (insecure: boolean) => base.extend({
  NEXT_PUBLIC_SITE_URL: httpsUnless(insecure, "NEXT_PUBLIC_SITE_URL"), ADMIN_ORIGIN: httpsUnless(insecure, "ADMIN_ORIGIN"),
  CLOUDINARY_CLOUD_NAME: req("CLOUDINARY_CLOUD_NAME"), CLOUDINARY_API_KEY: req("CLOUDINARY_API_KEY"), CLOUDINARY_API_SECRET: req("CLOUDINARY_API_SECRET"),
  SUPABASE_URL: z.string().url("SUPABASE_URL must be a URL"), SUPABASE_SERVICE_ROLE_KEY: req("SUPABASE_SERVICE_ROLE_KEY"),
  RESEND_API_KEY: req("RESEND_API_KEY"), RESEND_FROM: req("RESEND_FROM"), MSG91_AUTH_KEY: req("MSG91_AUTH_KEY"), MSG91_TEMPLATE_ID: req("MSG91_TEMPLATE_ID")
});
/** Returns the problems by variable name only. Values are never included, so logs cannot leak secrets. */
export function validateEnv(env: Record<string, string | undefined> = process.env, isProd = env.NODE_ENV === "production") {
  const r = (isProd ? production(env.ALLOW_INSECURE_URLS === "1") : base).safeParse(env);
  return r.success ? { ok: true as const, errors: [] as string[] } : { ok: false as const, errors: r.error.issues.map((i) => `${String(i.path[0])}: ${i.message}`) };
}
