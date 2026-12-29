// import "server-only";
// import { toHtml } from "./email-format";
// /** Sends through Resend. Returns false when email is not configured (never throws for that); throws if Resend rejects the request. */
// export async function sendEmail(o: { to: string; subject: string; text: string }): Promise<boolean> {
//   const key = process.env.RESEND_API_KEY, from = process.env.RESEND_FROM;
//   if (!key || !from) { if (process.env.NODE_ENV === "development") console.info(`[dev email] to=${o.to} subject=${o.subject}`); return false; }
//   const res = await fetch(process.env.RESEND_API_URL ?? "https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to: [o.to], subject: o.subject, text: o.text, html: toHtml(o.text) }) });
//   if (!res.ok) throw new Error(`Resend responded ${res.status}`);
//   return true;
// }


import "server-only";
import { toHtml } from "./email-format";

/** Sends through Resend. Returns false when email is not configured (never throws for that); throws if Resend rejects the request. */
export async function sendEmail(o: { to: string; subject: string; text: string }): Promise<boolean> {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM?.trim();
  const apiUrl = process.env.RESEND_API_URL?.trim() || "https://api.resend.com/emails";

  if (!key || !from) {
    if (process.env.NODE_ENV === "development") {
      console.info(
        `[dev email] to=${o.to} subject=${o.subject} (hasKey=${Boolean(key)}, hasFrom=${Boolean(from)}, cwd=${process.cwd()})`
      );
    }
    return false;
  }

  const res = await fetch(apiUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [o.to],
      subject: o.subject,
      text: o.text,
      html: toHtml(o.text),
    }),
  });

  if (!res.ok) {
    const details = await res.text().catch(() => "");
    throw new Error(`Resend responded ${res.status}${details ? `: ${details}` : ""}`);
  }

  return true;
}