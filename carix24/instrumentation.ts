/** Runs once when the server starts. In production a missing or malformed setting stops the deployment instead of failing later for users. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { validateEnv } = await import("./lib/env"); const r = validateEnv();
  if (r.ok) return;
  console.error(`Invalid environment configuration:\n - ${r.errors.join("\n - ")}`);
  if (process.env.NODE_ENV === "production") throw new Error("Invalid environment configuration (see log)");
}
