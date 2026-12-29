import "server-only";
import { HttpError } from "./api";
/** MSG91 OTP. In development without keys the code is printed to the server console. In production missing keys is an error. */
export async function sendOtpSms(phone10: string, code: string) {
  const key = process.env.MSG91_AUTH_KEY, tpl = process.env.MSG91_TEMPLATE_ID;
  if (!key || !tpl) {
    if (process.env.NODE_ENV === "production") throw new HttpError(503, "SMS service is not configured");
    console.warn(`[dev only] OTP for ${phone10}: ${code}`); return;
  }
  const res = await fetch(`${process.env.MSG91_API_URL ?? "https://control.msg91.com/api/v5/otp"}?${new URLSearchParams({ template_id: tpl, mobile: `91${phone10}`, otp: code })}`, { method: "POST", headers: { authkey: key, "content-type": "application/json" }, body: "{}" });
  if (!res.ok) throw new HttpError(502, "Could not send the OTP. Please try again.");
}
