import "server-only";
import { sql } from "drizzle-orm";
import { db } from "./db";
import { HttpError } from "./api";
/** Fixed-window limiter stored in Postgres, so it works across serverless instances. */
export async function rateLimit(key: string, limit: number, windowSec: number, message = "Too many attempts. Please try again later.") {
  const rows = await db.execute(sql`
    insert into rate_limits (key, count, window_start) values (${key}, 1, now())
    on conflict (key) do update set
      count = case when rate_limits.window_start < now() - (${windowSec} * interval '1 second') then 1 else rate_limits.count + 1 end,
      window_start = case when rate_limits.window_start < now() - (${windowSec} * interval '1 second') then now() else rate_limits.window_start end
    returning count`);
  const r = rows as unknown as { count: number }[] | { rows: { count: number }[] };
  const row = Array.isArray(r) ? r[0] : r.rows[0];
  if (Number(row.count) > limit) throw new HttpError(429, message);
}
