// // /** Runs once when the server starts. In production a missing or malformed setting stops the deployment instead of failing later for users. */
// // export async function register() {
// //   if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
// //   const { validateEnv } = await import("./lib/env"); const r = validateEnv();
// //   if (r.ok) return;
// //   console.error(`Invalid environment configuration:\n - ${r.errors.join("\n - ")}`);
// //   if (process.env.NODE_ENV === "production") throw new Error("Invalid environment configuration (see log)");
// // }



// let hasValidatedEnv = false;

// /**
//  * Runs once when the Node.js server starts.
//  * In production, a missing or malformed setting stops startup early.
//  */
// export async function register() {
//   if (hasValidatedEnv) return;

//   if (
//     process.env.NEXT_RUNTIME !== "nodejs" ||
//     process.env.NEXT_PHASE === "phase-production-build"
//   ) {
//     return;
//   }

//   hasValidatedEnv = true;

//   const { validateEnv } = await import("./lib/env");
//   const result = validateEnv();

//   if (result.ok) return;

//   const details = result.errors.map((err) => ` - ${err}`).join("\n");
//   console.error(`Invalid environment configuration:\n${details}`);

//   if (process.env.NODE_ENV === "production") {
//     const error = new Error(
//       `Invalid environment configuration:\n${details}`
//     );
//     error.name = "EnvValidationError";
//     throw error;
//   }
// }




let hasValidatedEnv = false;

/**
 * Runs once when the Node.js server starts.
 * Fails fast in production if required environment variables are invalid.
 */
export async function register() {
  if (hasValidatedEnv) return;

  if (
    process.env.NEXT_RUNTIME !== "nodejs" ||
    process.env.NEXT_PHASE === "phase-production-build"
  ) {
    return;
  }

  const { validateEnv } = await import("./lib/env");
  const result = validateEnv();

  if (result.ok) {
    hasValidatedEnv = true;
    return;
  }

  const details = result.errors.map((err) => ` - ${err}`).join("\n");
  console.error(`Invalid environment configuration:\n${details}`);

  if (process.env.NODE_ENV === "production") {
    const error = new Error(`Invalid environment configuration:\n${details}`);
    error.name = "EnvValidationError";
    throw error;
  }
}