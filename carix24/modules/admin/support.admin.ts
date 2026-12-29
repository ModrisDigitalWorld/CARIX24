import "server-only";
import { and, asc, desc, eq, ilike, ne, or, sql, SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import { like, type Ctx, type ListQuery } from "@/lib/admin";
import { withNotes } from "@/modules/notifications/notifications.service";
import { auditLogs, supportMessages, supportTickets, users } from "@/db/schema";

export const ticketPatch = z.object({ status: z.enum(["open", "closed"]).optional(), priority: z.enum(["normal", "high"]).optional(), reply: z.string().trim().min(1).max(2000).optional() })
  .refine((v) => v.status || v.priority || v.reply, "Nothing to update");

/** kind "complaint" lists complaints only; "support" lists every other category. */
export function ticketsAdmin(kind: "complaint" | "support") {
  const cat = () => (kind === "complaint" ? eq(supportTickets.category, "complaint") : ne(supportTickets.category, "complaint"));
  return {
    list: async (q: ListQuery) => {
      const w: SQL[] = [cat()]; if (q.status) w.push(sql`${supportTickets.status}::text = ${q.status}`); if (q.q) w.push(or(ilike(supportTickets.subject, like(q.q)), ilike(users.name, like(q.q)))!);
      const [rows, [c]] = await Promise.all([
        db.select({ id: supportTickets.id, subject: supportTickets.subject, user: users.name, category: supportTickets.category, priority: supportTickets.priority, status: supportTickets.status }).from(supportTickets).innerJoin(users, eq(users.id, supportTickets.userId)).where(and(...w)).orderBy(desc(supportTickets.updatedAt)).limit(q.pageSize).offset((q.page - 1) * q.pageSize),
        db.select({ n: sql<number>`count(*)::int` }).from(supportTickets).innerJoin(users, eq(users.id, supportTickets.userId)).where(and(...w))]);
      return { rows, total: c.n };
    },
    get: async (id: string) => {
      const [t] = await db.select({ id: supportTickets.id, subject: supportTickets.subject, category: supportTickets.category, priority: supportTickets.priority, status: supportTickets.status, userName: users.name, userEmail: users.email, userPhone: users.phone })
        .from(supportTickets).innerJoin(users, eq(users.id, supportTickets.userId)).where(and(eq(supportTickets.id, id), cat()));
      if (!t) throw new HttpError(404, "Ticket not found");
      const messages = await db.select({ id: supportMessages.id, isStaff: supportMessages.isStaff, body: supportMessages.body, at: supportMessages.createdAt, author: users.name }).from(supportMessages).innerJoin(users, eq(users.id, supportMessages.authorId)).where(eq(supportMessages.ticketId, id)).orderBy(asc(supportMessages.createdAt));
      return { ...t, messages };
    },
    update: async (id: string, body: unknown, { actor, ip }: Ctx) => {
      const p = ticketPatch.parse(body);
      return withNotes(async (tx, push) => {
        const [t] = await tx.select().from(supportTickets).where(and(eq(supportTickets.id, id), cat())).for("update");
        if (!t) throw new HttpError(404, "Ticket not found");
        let status = p.status ?? t.status;
        if (p.reply) {
          await tx.insert(supportMessages).values({ ticketId: id, authorId: actor.id, isStaff: true, body: p.reply }); if (!p.status) status = "answered";
          push({ userId: t.userId, title: "Carix24 support replied to your ticket", body: `Re: ${t.subject}\n\n${p.reply}`, link: `/support/${id}`, email: true });
        } else if (p.status === "closed" && t.status !== "closed") push({ userId: t.userId, title: "Your support ticket was closed", body: `Re: ${t.subject}`, link: `/support/${id}` });
        await tx.update(supportTickets).set({ status, ...(p.priority && { priority: p.priority }), updatedAt: new Date() }).where(eq(supportTickets.id, id));
        await tx.insert(auditLogs).values({ actorId: actor.id, action: p.reply ? "ticket.replied" : "ticket.updated", entity: "ticket", entityId: id, ip });
        return { id, status };
      });
    }
  };
}
