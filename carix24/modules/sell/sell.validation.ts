// import { z } from "zod";
// import { CITIES, COLOURS } from "@/config/site";
// import { INSURANCE_TYPES } from "@/config/sell";

// const thisYear = () => new Date().getFullYear();
// export const normaliseReg = (v: string) => v.replace(/[\s-]/g, "").toUpperCase();
// export const REG_RE = /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/;
// /** HR05AB1234 -> HR05, DL4CAB1234 -> DL04 (the "RTO" chip shown on cards) */
// export const rtoFromRegistration = (reg: string) => { const m = /^([A-Z]{2})(\d{1,2})/.exec(normaliseReg(reg)); return m ? `${m[1]}${m[2].padStart(2, "0")}` : null; };

// /** Lenient schema for saving a draft: types and lengths only, so half-filled forms can be saved. */
// const s = (n: number) => z.string().trim().max(n);
// const num = z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().finite().optional());
// export const draftPatch = z.object({
//   brandId: s(40), modelId: s(40), variantId: s(40), manufacturingYear: num, registrationYear: num, registrationNumber: s(20), kmDriven: num, ownershipCount: num, colour: s(20),
//   insuranceType: s(20), insuranceValidUntil: s(10), expectedPrice: num, city: s(60), hubId: s(40), description: s(2000), features: z.array(s(60)).max(30)
// }).partial();

// const int = (min: number, max: number, msg: string) => z.coerce.number({ invalid_type_error: msg }).int(msg).min(min, msg).max(max, msg);
// export const submitSchema = z.object({
//   brandId: z.string().uuid("Pick a brand"), modelId: z.string().uuid("Pick a model"), variantId: z.string().uuid("Pick a variant"),
//   manufacturingYear: int(1990, thisYear(), "Enter a valid manufacturing year"), registrationYear: int(1990, thisYear(), "Enter a valid registration year"),
//   registrationNumber: z.string().transform(normaliseReg).refine((v) => REG_RE.test(v), "Enter a valid registration number, e.g. HR05AB1234"),
//   kmDriven: int(0, 999_999, "Enter kilometres driven (0 to 999999)"), ownershipCount: int(1, 6, "Ownership must be between 1 and 6"),
//   colour: z.string().transform((v) => v.toLowerCase()).refine((v) => COLOURS.some((c) => c.name === v), "Pick a colour"),
//   insuranceType: z.enum(INSURANCE_TYPES, { errorMap: () => ({ message: "Pick the insurance type" }) }),
//   insuranceValidUntil: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter the insurance expiry date").refine((d) => !Number.isNaN(Date.parse(d)), "Enter a valid date").optional(),
//   expectedPrice: int(20_000, 100_000_000, "Enter a price between ₹20,000 and ₹10 crore"),
//   city: z.string().refine((v) => CITIES.some((c) => c.name === v), "Pick a city"), hubId: z.string().uuid().optional().or(z.literal("").transform(() => undefined)),
//   description: z.string().trim().max(2000, "Description is too long").default(""), features: z.array(z.string().trim().min(1).max(60)).max(30).default([])
// }).superRefine((v, ctx) => {
//   if (v.registrationYear < v.manufacturingYear) ctx.addIssue({ code: "custom", path: ["registrationYear"], message: "Registration year cannot be before the manufacturing year" });
//   if (v.insuranceType !== "none" && !v.insuranceValidUntil) ctx.addIssue({ code: "custom", path: ["insuranceValidUntil"], message: "Enter the insurance expiry date" });
// });
// const LABELS: Record<string, string> = { brandId: "brand", modelId: "model", variantId: "variant", manufacturingYear: "manufacturing year", registrationYear: "registration year", registrationNumber: "registration number", kmDriven: "kilometres driven", ownershipCount: "ownership", colour: "colour", insuranceType: "insurance type", insuranceValidUntil: "insurance expiry date", expectedPrice: "expected price", city: "city" };
// /** Replaces Zod's bare "Required" with a message that names the field. Use as parse(data, { errorMap }). */
// export const friendlyErrors = (issue: { code: string; path: (string | number)[]; received?: unknown }, ctx: { defaultError: string }) =>
//   issue.code === "invalid_type" && issue.received === "undefined" ? { message: `Please fill in the ${LABELS[String(issue.path[0])] ?? issue.path[0]}` } : { message: ctx.defaultError };
// export type SubmitInput = z.infer<typeof submitSchema>;
// export interface DraftPhoto { category: string; publicId: string; url: string; fresh?: boolean }
// export interface DraftDoc { kind: string; path: string; mime: string; size: number }


import { z } from "zod";
import { CITIES, COLOURS } from "@/config/site";
import { INSURANCE_TYPES } from "@/config/sell";

const thisYear = () => new Date().getFullYear();
export const normaliseReg = (v: string) => v.replace(/[\s-]/g, "").toUpperCase();
export const REG_RE = /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/;
/** HR05AB1234 -> HR05, DL4CAB1234 -> DL04 (the "RTO" chip shown on cards) */
export const rtoFromRegistration = (reg: string) => {
  const m = /^([A-Z]{2})(\d{1,2})/.exec(normaliseReg(reg));
  return m ? `${m[1]}${m[2].padStart(2, "0")}` : null;
};

/** Lenient schema for saving a draft: types and lengths only, so half-filled forms can be saved. */
const s = (n: number) => z.string().trim().max(n);
const num = z.preprocess(
  (v) => (v === "" || v == null ? undefined : v),
  z.coerce.number().finite().optional()
);
export const draftPatch = z
  .object({
    brandId: s(40),
    modelId: s(40),
    variantId: s(40),
    manufacturingYear: num,
    registrationYear: num,
    registrationNumber: s(20),
    kmDriven: num,
    ownershipCount: num,
    colour: s(20),
    insuranceType: s(20),
    insuranceValidUntil: s(10),
    expectedPrice: num,
    city: s(60),
    hubId: s(40),
    description: s(2000),
    features: z.array(s(60)).max(30),
  })
  .partial();

const int = (min: number, max: number, msg: string) =>
  z.coerce.number({ error: msg }).int(msg).min(min, msg).max(max, msg);

export const submitSchema = z
  .object({
    brandId: z.string().uuid("Pick a brand"),
    modelId: z.string().uuid("Pick a model"),
    variantId: z.string().uuid("Pick a variant"),
    manufacturingYear: int(1990, thisYear(), "Enter a valid manufacturing year"),
    registrationYear: int(1990, thisYear(), "Enter a valid registration year"),
    registrationNumber: z
      .string()
      .transform(normaliseReg)
      .refine((v) => REG_RE.test(v), "Enter a valid registration number, e.g. HR05AB1234"),
    kmDriven: int(0, 999_999, "Enter kilometres driven (0 to 999999)"),
    ownershipCount: int(1, 6, "Ownership must be between 1 and 6"),
    colour: z
      .string()
      .transform((v) => v.toLowerCase())
      .refine((v) => COLOURS.some((c) => c.name === v), "Pick a colour"),
    insuranceType: z.enum(INSURANCE_TYPES, {
      error: "Pick the insurance type",
    }),
    insuranceValidUntil: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter the insurance expiry date")
      .refine((d) => !Number.isNaN(Date.parse(d)), "Enter a valid date")
      .optional(),
    expectedPrice: int(20_000, 100_000_000, "Enter a price between ₹20,000 and ₹10 crore"),
    city: z.string().refine((v) => CITIES.some((c) => c.name === v), "Pick a city"),
    hubId: z.string().uuid().optional().or(z.literal("").transform(() => undefined)),
    description: z.string().trim().max(2000, "Description is too long").default(""),
    features: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  })
  .superRefine((v, ctx) => {
    if (v.registrationYear < v.manufacturingYear) {
      ctx.addIssue({
        code: "custom",
        path: ["registrationYear"],
        message: "Registration year cannot be before the manufacturing year",
      });
    }
    if (v.insuranceType !== "none" && !v.insuranceValidUntil) {
      ctx.addIssue({
        code: "custom",
        path: ["insuranceValidUntil"],
        message: "Enter the insurance expiry date",
      });
    }
  });

const LABELS: Record<string, string> = {
  brandId: "brand",
  modelId: "model",
  variantId: "variant",
  manufacturingYear: "manufacturing year",
  registrationYear: "registration year",
  registrationNumber: "registration number",
  kmDriven: "kilometres driven",
  ownershipCount: "ownership",
  colour: "colour",
  insuranceType: "insurance type",
  insuranceValidUntil: "insurance expiry date",
  expectedPrice: "expected price",
  city: "city",
};

/** Helper to format Zod issues with field-aware missing-value messages. */
export const friendlyErrors = (
  issue: { code: string; path: PropertyKey[]; input?: unknown; message?: string },
  ctx?: { defaultError?: string }
) => {
  const fallback = issue.message ?? ctx?.defaultError ?? "Invalid value";
  if (issue.code === "invalid_type" && issue.input === undefined) {
    const key = String(issue.path[0] ?? "");
    return { message: `Please fill in the ${LABELS[key] ?? key}` };
  }
  return { message: fallback };
};

export type SubmitInput = z.infer<typeof submitSchema>;
export interface DraftPhoto {
  category: string;
  publicId: string;
  url: string;
  fresh?: boolean;
}
export interface DraftDoc {
  kind: string;
  path: string;
  mime: string;
  size: number;
}