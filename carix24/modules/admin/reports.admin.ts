import "server-only";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { rowsOf } from "@/lib/admin";
import { brands, carModels, carVariants, vehicles } from "@/db/schema";

const IST = sql.raw("'Asia/Kolkata'");
interface Day { date: string; newUsers: number; listings: number; published: number; testDrives: number; requests: number; sales: number; salesValue: number }
/** Business report for the last N days (India Standard Time day boundaries). */
export async function getReport(daysIn: number) {
  const days = Math.min(365, Math.max(1, Math.trunc(daysIn) || 30));
  const d = (col: string) => sql.raw(`(${col} at time zone 'Asia/Kolkata')::date`);
  const daily = rowsOf<Day>(await db.execute(sql`
    with d as (select generate_series((now() at time zone ${IST})::date - (${days}::int - 1), (now() at time zone ${IST})::date, interval '1 day')::date as day)
    select to_char(d.day, 'YYYY-MM-DD') as date,
      (select count(*)::int from users u where u.deleted_at is null and ${d("u.created_at")} = d.day) as "newUsers",
      (select count(*)::int from vehicles v where v.deleted_at is null and ${d("v.created_at")} = d.day) as listings,
      (select count(*)::int from vehicles v where v.published_at is not null and ${d("v.published_at")} = d.day) as published,
      (select count(*)::int from bookings b where ${d("b.created_at")} = d.day) as "testDrives",
      (select count(*)::int from purchase_requests p where ${d("p.created_at")} = d.day) as requests,
      (select count(*)::int from transaction_records t where ${d("t.completed_at")} = d.day) as sales,
      (select coalesce(sum(t.final_price), 0)::float from transaction_records t where ${d("t.completed_at")} = d.day) as "salesValue"
    from d order by d.day`));
  const sum = (k: keyof Omit<Day, "date">) => daily.reduce((a, r) => a + Number(r[k]), 0);
  const [topBrands, byCity, [views], [avg]] = await Promise.all([
    db.select({ brand: brands.name, count: sql<number>`count(*)::int` }).from(vehicles).innerJoin(carVariants, eq(carVariants.id, vehicles.variantId)).innerJoin(carModels, eq(carModels.id, carVariants.modelId)).innerJoin(brands, eq(brands.id, carModels.brandId)).where(and(eq(vehicles.status, "published"), isNull(vehicles.deletedAt))).groupBy(brands.name).orderBy(desc(sql`count(*)`)).limit(5),
    db.select({ city: vehicles.city, count: sql<number>`count(*)::int` }).from(vehicles).where(and(eq(vehicles.status, "published"), isNull(vehicles.deletedAt))).groupBy(vehicles.city).orderBy(desc(sql`count(*)`)),
    db.select({ n: sql<number>`coalesce(sum(${vehicles.viewCount}), 0)::int` }).from(vehicles).where(and(eq(vehicles.status, "published"), isNull(vehicles.deletedAt))),
    rowsOf<{ h: number | null }>(await db.execute(sql`select avg(extract(epoch from (h.created_at - v.created_at)) / 3600)::float as h from vehicle_status_history h join vehicles v on v.id = h.vehicle_id where h.to_status = 'published' and ${d("h.created_at")} >= (now() at time zone ${IST})::date - (${days}::int - 1)`))
  ]);
  const totals = { newUsers: sum("newUsers"), listingsSubmitted: sum("listings"), listingsPublished: sum("published"), testDrives: sum("testDrives"), purchaseRequests: sum("requests"), salesCompleted: sum("sales"), salesValue: sum("salesValue") };
  return { days, totals, daily, topBrands, byCity, funnel: { views: views.n, testDrives: totals.testDrives, purchaseRequests: totals.purchaseRequests, sales: totals.salesCompleted }, avgHoursToApproval: avg?.h == null ? null : Math.round(Number(avg.h) * 10) / 10 };
}
