import { z } from "zod";
export const loginBody = z.object({ email: z.string().trim().toLowerCase().email().max(254), password: z.string().min(8).max(128) });
export const passwordRule = z.string().min(10, "Password must be at least 10 characters").max(128).regex(/[A-Za-z]/, "Password needs a letter").regex(/\d/, "Password needs a number");
export const registerBody = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(254),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  password: passwordRule, role: z.enum(["buyer", "seller", "dealer"]),
  businessName: z.string().trim().max(120).optional()
}).refine((v) => v.role !== "dealer" || (v.businessName && v.businessName.length >= 2), { path: ["businessName"], message: "Dealership name is required" });
export const otpBody = z.object({ code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code") });
export type RegisterInput = z.infer<typeof registerBody>;
export const forgotBody = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email").max(254) });
export const resetBody = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/, "This reset link is invalid or has expired"), password: passwordRule, confirm: z.string() }).refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match" });
