// // Dev/staging seed: permissions, roles and ONE super admin from env vars. Idempotent. Never ship real passwords in code.
// import postgres from "postgres";
// import { drizzle } from "drizzle-orm/postgres-js";
// import { eq } from "drizzle-orm";
// import bcrypt from "bcryptjs";
// import * as s from "./schema";

// const { DATABASE_URL, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD } = process.env;
// if (!DATABASE_URL || !SEED_ADMIN_EMAIL || !SEED_ADMIN_PASSWORD || SEED_ADMIN_PASSWORD.length < 12) throw new Error("Set DATABASE_URL, SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (12+ chars)");
// const client = postgres(DATABASE_URL, { max: 1, prepare: false });
// const db = drizzle(client);

// const PERMS = ["dashboard.read", "users.read", "users.update", "vehicles.read", "vehicles.approve", "vehicles.update", "vehicles.delete", "bookings.read", "bookings.update",
//   "purchases.read", "purchases.update", "catalog.manage", "inspections.manage", "dealers.verify", "sellers.verify", "support.manage", "notifications.manage", "cms.manage", "audit.read", "roles.manage", "reports.read"];
// const ROLES = ["super_admin", "admin", "staff", "buyer", "seller", "dealer"];

// await db.insert(s.permissions).values(PERMS.map((key) => ({ key }))).onConflictDoNothing();
// await db.insert(s.roles).values(ROLES.map((name) => ({ name }))).onConflictDoNothing();
// const P = await db.select().from(s.permissions), R = await db.select().from(s.roles);
// const rid = (n: string) => R.find((r) => r.name === n)!.id;
// const grant = (role: string, keys: string[]) => P.filter((p) => keys.includes(p.key)).map((p) => ({ roleId: rid(role), permissionId: p.id }));
// const rows = [...grant("admin", PERMS.filter((k) => k !== "roles.manage")),
//   ...grant("staff", PERMS.filter((k) => k.endsWith(".read") || ["bookings.update", "purchases.update"].includes(k)))];
// if (rows.length) await db.insert(s.rolePermissions).values(rows).onConflictDoNothing();

// const email = SEED_ADMIN_EMAIL.toLowerCase();
// await db.insert(s.users).values({ email, name: "Super Admin", passwordHash: await bcrypt.hash(SEED_ADMIN_PASSWORD, 12), status: "active", isVerified: true, emailVerifiedAt: new Date() }).onConflictDoNothing();
// const [admin] = await db.select().from(s.users).where(eq(s.users.email, email));
// await db.insert(s.userRoles).values({ userId: admin.id, roleId: rid("super_admin") }).onConflictDoNothing();
// console.log(`Seeded. Super admin: ${email}`);
// await client.end();





// Dev/staging seed: permissions, roles and ONE super admin from env vars. Idempotent. Never ship real passwords in code.
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import * as s from "./schema";

const { DATABASE_URL, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD } = process.env;
if (
  !DATABASE_URL ||
  !SEED_ADMIN_EMAIL ||
  !SEED_ADMIN_PASSWORD ||
  SEED_ADMIN_PASSWORD.length < 12
) {
  throw new Error(
    "Set DATABASE_URL, SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (12+ chars)"
  );
}

const client = postgres(DATABASE_URL, { max: 1, prepare: false });
const db = drizzle(client);

const PERMS = [
  "dashboard.read",
  "users.read",
  "users.update",
  "vehicles.read",
  "vehicles.approve",
  "vehicles.update",
  "vehicles.delete",
  "bookings.read",
  "bookings.update",
  "purchases.read",
  "purchases.update",
  "catalog.manage",
  "inspections.manage",
  "dealers.verify",
  "sellers.verify",
  "support.manage",
  "notifications.manage",
  "cms.manage",
  "audit.read",
  "roles.manage",
  "reports.read",
];

const ROLES = ["super_admin", "admin", "staff", "buyer", "seller", "dealer"];

async function seed() {
  try {
    await db
      .insert(s.permissions)
      .values(PERMS.map((key) => ({ key })))
      .onConflictDoNothing();

    await db
      .insert(s.roles)
      .values(ROLES.map((name) => ({ name })))
      .onConflictDoNothing();

    const P = await db.select().from(s.permissions);
    const R = await db.select().from(s.roles);
    const rid = (n: string) => R.find((r) => r.name === n)!.id;
    const grant = (role: string, keys: string[]) =>
      P.filter((p) => keys.includes(p.key)).map((p) => ({
        roleId: rid(role),
        permissionId: p.id,
      }));

    const rows = [
      ...grant("admin", PERMS.filter((k) => k !== "roles.manage")),
      ...grant(
        "staff",
        PERMS.filter(
          (k) => k.endsWith(".read") || ["bookings.update", "purchases.update"].includes(k)
        )
      ),
    ];

    if (rows.length) {
      await db.insert(s.rolePermissions).values(rows).onConflictDoNothing();
    }

    const email = SEED_ADMIN_EMAIL!.toLowerCase();
    await db
      .insert(s.users)
      .values({
        email,
        name: "Super Admin",
        passwordHash: await bcrypt.hash(SEED_ADMIN_PASSWORD!, 12),
        status: "active",
        isVerified: true,
        emailVerifiedAt: new Date(),
      })
      .onConflictDoNothing();

    const [admin] = await db
      .select()
      .from(s.users)
      .where(eq(s.users.email, email));

    await db
      .insert(s.userRoles)
      .values({ userId: admin.id, roleId: rid("super_admin") })
      .onConflictDoNothing();

    console.log(`Seeded. Super admin: ${email}`);
  } finally {
    await client.end();
  }
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});