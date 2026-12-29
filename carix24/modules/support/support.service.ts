// import "server-only";
// import { and, asc, desc, eq } from "drizzle-orm";
// import { z } from "zod";
// import { db } from "@/lib/db";
// import { HttpError } from "@/lib/api";
// import { rateLimit } from "@/lib/ratelimit";
// import { staffWith, withNotes } from "@/modules/notifications/notifications.service";
// import { supportMessages, supportTickets } from "@/db/schema";

// export const CATEGORIES = ["general", "listing", "booking", "purchase", "complaint"] as const;
// export const ticketBody = z.object({ subject: z.string().trim().min(3, "Enter a subject (at least 3 characters)").max(120), category: z.enum(CATEGORIES, { errorMap: () => ({ message: "Pick a category" }) }), message: z.string().trim().min(5, "Describe your issue (at least 5 characters)").max(2000, "Message is too long (2000 characters maximum)") });
// export const replyBody = z.object({ message: z.string().trim().min(1, "Write a reply").max(2000, "Reply is too long (2000 characters maximum)") });

// export async function createTicket(userId: string, input: z.infer<typeof ticketBody>) {
//   await rateLimit(`ticket:${userId}`, 5, 3600, "You have opened several tickets recently. Please wait before opening another.");
//   return withNotes(async (tx, push) => {
//     const [t] = await tx.insert(supportTickets).values({ userId, subject: input.subject, category: input.category }).returning();
//     await tx.insert(supportMessages).values({ ticketId: t.id, authorId: userId, body: input.message });
//     for (const id of await staffWith(tx, "support.manage")) push({ userId: id, title: input.category === "complaint" ? "New complaint" : "New support ticket", body: input.subject });
//     return t;
//   });
// }
// export const listTickets = (userId: string) => db.select().from(supportTickets).where(eq(supportTickets.userId, userId)).orderBy(desc(supportTickets.updatedAt));
// export async function getTicket(userId: string, id: string) {
//   const [t] = await db.select().from(supportTickets).where(and(eq(supportTickets.id, id), eq(supportTickets.userId, userId)));
//   if (!t) throw new HttpError(404, "Ticket not found");
//   const messages = await db.select({ id: supportMessages.id, isStaff: supportMessages.isStaff, body: supportMessages.body, createdAt: supportMessages.createdAt }).from(supportMessages).where(eq(supportMessages.ticketId, id)).orderBy(asc(supportMessages.createdAt));
//   return { ...t, messages };
// }
// export async function replyToTicket(userId: string, id: string, message: string) {
//   await rateLimit(`ticket-reply:${userId}`, 30, 3600);
//   return withNotes(async (tx, push) => {
//     const [t] = await tx.select().from(supportTickets).where(and(eq(supportTickets.id, id), eq(supportTickets.userId, userId))).for("update");
//     if (!t) throw new HttpError(404, "Ticket not found");
//     if (t.status === "closed") throw new HttpError(409, "This ticket is closed. Open a new ticket if you still need help.");
//     await tx.insert(supportMessages).values({ ticketId: id, authorId: userId, body: message });
//     await tx.update(supportTickets).set({ status: "open", updatedAt: new Date() }).where(eq(supportTickets.id, id));
//     for (const sid of await staffWith(tx, "support.manage")) push({ userId: sid, title: "New reply on a ticket", body: t.subject });
//     return { id };
//   });
// }
// export async function closeTicket(userId: string, id: string) {
//   const r = await db.update(supportTickets).set({ status: "closed", updatedAt: new Date() }).where(and(eq(supportTickets.id, id), eq(supportTickets.userId, userId))).returning({ id: supportTickets.id });
//   if (!r.length) throw new HttpError(404, "Ticket not found");
// }




import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import { rateLimit } from "@/lib/ratelimit";
import { staffWith, withNotes } from "@/modules/notifications/notifications.service";
import { supportMessages, supportTickets } from "@/db/schema";

export const CATEGORIES = ["general", "listing", "booking", "purchase", "complaint"] as const;
export const ticketBody = z.object({
  subject: z.string().trim().min(3, "Enter a subject (at least 3 characters)").max(120),
  category: z.enum(CATEGORIES, { error: "Pick a category" }),
  message: z
    .string()
    .trim()
    .min(5, "Describe your issue (at least 5 characters)")
    .max(2000, "Message is too long (2000 characters maximum)"),
});
export const replyBody = z.object({
  message: z.string().trim().min(1, "Write a reply").max(2000, "Reply is too long (2000 characters maximum)"),
});

export async function createTicket(userId: string, input: z.infer<typeof ticketBody>) {
  await rateLimit(
    `ticket:${userId}`,
    5,
    3600,
    "You have opened several tickets recently. Please wait before opening another."
  );
  return withNotes(async (tx, push) => {
    const [t] = await tx
      .insert(supportTickets)
      .values({ userId, subject: input.subject, category: input.category })
      .returning();
    await tx.insert(supportMessages).values({ ticketId: t.id, authorId: userId, body: input.message });
    for (const id of await staffWith(tx, "support.manage")) {
      push({
        userId: id,
        title: input.category === "complaint" ? "New complaint" : "New support ticket",
        body: input.subject,
      });
    }
    return t;
  });
}

export const listTickets = (userId: string) =>
  db
    .select()
    .from(supportTickets)
    .where(eq(supportTickets.userId, userId))
    .orderBy(desc(supportTickets.updatedAt));

export async function getTicket(userId: string, id: string) {
  const [t] = await db
    .select()
    .from(supportTickets)
    .where(and(eq(supportTickets.id, id), eq(supportTickets.userId, userId)));
  if (!t) throw new HttpError(404, "Ticket not found");
  const messages = await db
    .select({
      id: supportMessages.id,
      isStaff: supportMessages.isStaff,
      body: supportMessages.body,
      createdAt: supportMessages.createdAt,
    })
    .from(supportMessages)
    .where(eq(supportMessages.ticketId, id))
    .orderBy(asc(supportMessages.createdAt));
  return { ...t, messages };
}

export async function replyToTicket(userId: string, id: string, message: string) {
  await rateLimit(`ticket-reply:${userId}`, 30, 3600);
  return withNotes(async (tx, push) => {
    const [t] = await tx
      .select()
      .from(supportTickets)
      .where(and(eq(supportTickets.id, id), eq(supportTickets.userId, userId)))
      .for("update");
    if (!t) throw new HttpError(404, "Ticket not found");
    if (t.status === "closed") {
      throw new HttpError(409, "This ticket is closed. Open a new ticket if you still need help.");
    }
    await tx.insert(supportMessages).values({ ticketId: id, authorId: userId, body: message });
    await tx
      .update(supportTickets)
      .set({ status: "open", updatedAt: new Date() })
      .where(eq(supportTickets.id, id));
    for (const sid of await staffWith(tx, "support.manage")) {
      push({ userId: sid, title: "New reply on a ticket", body: t.subject });
    }
    return { id };
  });
}

export async function closeTicket(userId: string, id: string) {
  const r = await db
    .update(supportTickets)
    .set({ status: "closed", updatedAt: new Date() })
    .where(and(eq(supportTickets.id, id), eq(supportTickets.userId, userId)))
    .returning({ id: supportTickets.id });
  if (!r.length) throw new HttpError(404, "Ticket not found");
}