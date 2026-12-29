import bcrypt from "bcryptjs";
import { and, eq, isNull } from "drizzle-orm";
import { ok, handle, preflight, HttpError } from "@/lib/api";
import { db } from "@/lib/db";
import { signToken, loadAdminActor } from "@/lib/auth";
import { loginBody } from "@/modules/auth/auth.validation";
import { users, auditLogs } from "@/db/schema";

const MAX_FAILS = 5, LOCK_MS = 15 * 60_000;
const DUMMY = bcrypt.hashSync("not-a-real-password", 12); // equalises timing when the email is unknown
const bad = () => new HttpError(401, "Invalid email or password");

export async function POST(req: Request) {
  try {
    const body = loginBody.parse(await req.json());
    const [u] = await db.select().from(users).where(and(eq(users.email, body.email), isNull(users.deletedAt)));
    if (u?.lockedUntil && u.lockedUntil > new Date()) throw new HttpError(429, "Too many failed attempts. Try again in 15 minutes.");
    const valid = await bcrypt.compare(body.password, u?.passwordHash ?? DUMMY);
    if (!u || !u.passwordHash || !valid) {
      if (u) {
        const n = u.failedLogins + 1;
        await db.update(users).set(n >= MAX_FAILS ? { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MS) } : { failedLogins: n }).where(eq(users.id, u.id));
      }
      throw bad();
    }
    let actor;
    try { actor = await loadAdminActor(u.id); } catch { throw bad(); } // do not reveal that the password was right
    await db.update(users).set({ failedLogins: 0, lockedUntil: null }).where(eq(users.id, u.id));
    await db.insert(auditLogs).values({ actorId: u.id, action: "admin.login", entity: "user", entityId: u.id, ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() });
    return ok({ token: await signToken(u.id), user: { id: u.id, name: u.name, email: u.email, role: actor.role, permissions: actor.permissions } }, "Login successful");
  } catch (e) { return handle(e); }
}
export const OPTIONS = preflight;
