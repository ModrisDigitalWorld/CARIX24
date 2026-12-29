// import "server-only";
// import { and, desc, eq, inArray, isNull, notInArray, sql } from "drizzle-orm";
// import { z } from "zod";
// import { db } from "@/lib/db";
// import { HttpError } from "@/lib/api";
// import { rateLimit } from "@/lib/ratelimit";
// import { WEB_ROLES } from "@/lib/roles";
// import type { Ctx, ListQuery } from "@/lib/admin";
// import { notify, type Tx } from "@/modules/notifications/notifications.service";
// import { auditLogs, broadcasts, roles, userRoles, users } from "@/db/schema";

// export const AUDIENCES = ["all", "buyers", "sellers", "dealers", "staff"] as const;
// export const broadcastBody = z.object({
//   title: z.string().trim().min(3, "Title is too short").max(100, "Keep the title under 100 characters"), message: z.string().trim().min(3, "Message is too short").max(1000, "Keep the message under 1000 characters"),
//   audience: z.enum(AUDIENCES, { errorMap: () => ({ message: `Audience must be one of: ${AUDIENCES.join(", ")}` }) }),
//   link: z.string().trim().regex(/^\/(?![\/\\])[A-Za-z0-9\-_\/.?=&%#]*$/, "Link must be a path on this site, such as /buy-cars").max(200).optional().or(z.literal("").transform(() => undefined))
// });
// async function recipients(tx: Tx, audience: (typeof AUDIENCES)[number]) {
//   const base = [eq(users.status, "active"), isNull(users.deletedAt)];
//   const q = tx.selectDistinct({ id: users.id }).from(users);
//   const rows = audience === "all" ? await q.where(and(...base))
//     : audience === "staff" ? await q.innerJoin(userRoles, eq(userRoles.userId, users.id)).innerJoin(roles, eq(roles.id, userRoles.roleId)).where(and(...base, notInArray(roles.name, [...WEB_ROLES])))
//     : await q.innerJoin(userRoles, eq(userRoles.userId, users.id)).innerJoin(roles, eq(roles.id, userRoles.roleId)).where(and(...base, eq(roles.name, audience.slice(0, -1))));
//   return rows.map((r) => r.id);
// }
// export const broadcastAdmin = {
//   list: async (q: ListQuery) => { const [rows, [c]] = await Promise.all([db.select({ id: broadcasts.id, title: broadcasts.title, audience: broadcasts.audience, recipients: broadcasts.recipients, sentAt: broadcasts.createdAt }).from(broadcasts).orderBy(desc(broadcasts.createdAt)).limit(q.pageSize).offset((q.page - 1) * q.pageSize), db.select({ n: sql<number>`count(*)::int` }).from(broadcasts)]); return { rows: rows.map((r) => ({ ...r, sentAt: r.sentAt.toISOString() })), total: c.n }; },
//   /** In-app only (no mass email). Stored atomically: either every recipient gets it and the record exists, or nothing happens. */
//   create: async (body: unknown, { actor, ip }: Ctx) => {
//     const b = broadcastBody.parse(body); await rateLimit(`broadcast:${actor.id}`, 10, 86400, "Daily broadcast limit reached");
//     return db.transaction(async (tx) => {
//       const ids = await recipients(tx, b.audience); if (!ids.length) throw new HttpError(422, "There is nobody in that audience");
//       for (let i = 0; i < ids.length; i += 500) await notify(tx, ids.slice(i, i + 500).map((userId) => ({ userId, title: b.title, body: b.message, link: b.link })));
//       const [r] = await tx.insert(broadcasts).values({ title: b.title, message: b.message, link: b.link ?? null, audience: b.audience, recipients: ids.length, sentBy: actor.id }).returning();
//       await tx.insert(auditLogs).values({ actorId: actor.id, action: "broadcast.sent", entity: "broadcast", entityId: r.id, metadata: JSON.stringify({ audience: b.audience, recipients: ids.length }), ip });
//       return { id: r.id, recipients: ids.length };
//     });
//   }
// };




import "server-only";
import { and, desc, eq, isNull, notInArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import { rateLimit } from "@/lib/ratelimit";
import { WEB_ROLES } from "@/lib/roles";
import type { Ctx, ListQuery } from "@/lib/admin";
import { notify, type Tx } from "@/modules/notifications/notifications.service";
import { auditLogs, broadcasts, roles, userRoles, users } from "@/db/schema";

export const AUDIENCES = ["all", "buyers", "sellers", "dealers", "staff"] as const;
export const broadcastBody = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title is too short")
    .max(100, "Keep the title under 100 characters"),
  message: z
    .string()
    .trim()
    .min(3, "Message is too short")
    .max(1000, "Keep the message under 1000 characters"),
  audience: z.enum(AUDIENCES, {
    error: `Audience must be one of: ${AUDIENCES.join(", ")}`,
  }),
  link: z
    .string()
    .trim()
    .regex(
      /^\/(?![\/\\])[A-Za-z0-9\-_\/.?=&%#]*$/,
      "Link must be a path on this site, such as /buy-cars"
    )
    .max(200)
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

async function recipients(tx: Tx, audience: (typeof AUDIENCES)[number]) {
  const base = [eq(users.status, "active"), isNull(users.deletedAt)];
  const q = tx.selectDistinct({ id: users.id }).from(users);
  const rows =
    audience === "all"
      ? await q.where(and(...base))
      : audience === "staff"
        ? await q
            .innerJoin(userRoles, eq(userRoles.userId, users.id))
            .innerJoin(roles, eq(roles.id, userRoles.roleId))
            .where(and(...base, notInArray(roles.name, [...WEB_ROLES])))
        : await q
            .innerJoin(userRoles, eq(userRoles.userId, users.id))
            .innerJoin(roles, eq(roles.id, userRoles.roleId))
            .where(and(...base, eq(roles.name, audience.slice(0, -1))));
  return rows.map((r) => r.id);
}

export const broadcastAdmin = {
  list: async (q: ListQuery) => {
    const [rows, [c]] = await Promise.all([
      db
        .select({
          id: broadcasts.id,
          title: broadcasts.title,
          audience: broadcasts.audience,
          recipients: broadcasts.recipients,
          sentAt: broadcasts.createdAt,
        })
        .from(broadcasts)
        .orderBy(desc(broadcasts.createdAt))
        .limit(q.pageSize)
        .offset((q.page - 1) * q.pageSize),
      db.select({ n: sql<number>`count(*)::int` }).from(broadcasts),
    ]);
    return {
      rows: rows.map((r) => ({ ...r, sentAt: r.sentAt.toISOString() })),
      total: c.n,
    };
  },
  /** In-app only (no mass email). Stored atomically: either every recipient gets it and the record exists, or nothing happens. */
  create: async (body: unknown, { actor, ip }: Ctx) => {
    const b = broadcastBody.parse(body);
    await rateLimit(
      `broadcast:${actor.id}`,
      10,
      86400,
      "Daily broadcast limit reached"
    );
    return db.transaction(async (tx) => {
      const ids = await recipients(tx, b.audience);
      if (!ids.length)
        throw new HttpError(422, "There is nobody in that audience");
      for (let i = 0; i < ids.length; i += 500) {
        await notify(
          tx,
          ids.slice(i, i + 500).map((userId) => ({
            userId,
            title: b.title,
            body: b.message,
            link: b.link,
          }))
        );
      }
      const [r] = await tx
        .insert(broadcasts)
        .values({
          title: b.title,
          message: b.message,
          link: b.link ?? null,
          audience: b.audience,
          recipients: ids.length,
          sentBy: actor.id,
        })
        .returning();
      await tx.insert(auditLogs).values({
        actorId: actor.id,
        action: "broadcast.sent",
        entity: "broadcast",
        entityId: r.id,
        metadata: JSON.stringify({
          audience: b.audience,
          recipients: ids.length,
        }),
        ip,
      });
      return { id: r.id, recipients: ids.length };
    });
  },
};