// import "server-only";
// import { randomUUID } from "node:crypto";
// import { z } from "zod";
// import { db } from "@/lib/db";
// import { HttpError } from "@/lib/api";
// import { rateLimit } from "@/lib/ratelimit";
// import { parseCsv, toCsv } from "@/lib/csv";
// import { listOwnerVehicles, withdrawVehicle } from "@/modules/vehicles/vehicles.owner";
// import { submitSchema } from "@/modules/sell/sell.validation";
// import { friendlyErrors } from "@/modules/sell/sell.validation";
// import { brands, carModels, carVariants, vehicleDrafts } from "@/db/schema";

// export const MAX_IMPORT_ROWS = 100, MAX_IMPORT_BYTES = 200_000;
// export const IMPORT_COLUMNS = ["brand", "model", "variant", "manufacturing_year", "registration_year", "registration_number", "km_driven", "ownership", "colour", "insurance_type", "insurance_valid_until", "expected_price", "city", "description"];
// export const IMPORT_TEMPLATE = toCsv([IMPORT_COLUMNS, ["Honda", "City", "VX CVT", 2021, 2021, "HR05AB1234", 34000, 1, "white", "comprehensive", "2027-03-31", 985000, "Chandigarh", "Single owner, full service history"]]);

// export async function exportInventoryCsv(userId: string) {
//   const rows = await listOwnerVehicles(userId);
//   return toCsv([["id", "brand", "model", "variant", "year", "status", "price_inr", "views", "purchase_requests", "test_drives", "created"], ...rows.map((r) => [r.id, r.brand, r.model, r.variant, r.year, r.status, Number(r.price), r.views, r.requests, r.drives, r.createdAt.toISOString().slice(0, 10)])]);
// }
// export interface ImportResult { totalRows: number; created: number; errors: { line: number; message: string }[] }
// /** Creates one DRAFT per valid row (photos and documents are added afterwards in the normal wizard). Invalid rows are reported with their line number and skipped. */
// export async function importDrafts(userId: string, text: string): Promise<ImportResult> {
//   if (text.length > MAX_IMPORT_BYTES) throw new HttpError(413, "That file is too large (200 KB maximum)");
//   await rateLimit(`import:${userId}`, 5, 86400, "Daily import limit reached");
//   const table = parseCsv(text); if (table.length < 2) throw new HttpError(422, "The file needs a header row and at least one car");
//   const head = table[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_")), missing = ["brand", "model", "variant"].filter((c) => !head.includes(c)); if (missing.length) throw new HttpError(422, `Missing column: ${missing.join(", ")}`);
//   const data = table.slice(1); if (data.length > MAX_IMPORT_ROWS) throw new HttpError(422, `Too many rows (maximum ${MAX_IMPORT_ROWS} per import)`);
//   const [bs, ms, vs] = await Promise.all([db.select().from(brands), db.select().from(carModels), db.select().from(carVariants)]);
//   const errors: ImportResult["errors"] = [], drafts: { userId: string; vehicleId: string; data: Record<string, unknown> }[] = [];
//   data.forEach((cells, i) => {
//     const line = i + 2, r: Record<string, string> = {}; head.forEach((h, k) => (r[h] = (cells[k] ?? "").trim()));
//     const b = bs.find((x) => x.name.toLowerCase() === r.brand.toLowerCase()); if (!b) return void errors.push({ line, message: `Unknown brand "${r.brand}"` });
//     const m = ms.find((x) => x.brandId === b.id && x.name.toLowerCase() === r.model.toLowerCase()); if (!m) return void errors.push({ line, message: `Unknown model "${r.model}" for ${b.name}` });
//     const v = vs.find((x) => x.modelId === m.id && x.name.toLowerCase() === r.variant.toLowerCase()); if (!v) return void errors.push({ line, message: `Unknown variant "${r.variant}" for ${b.name} ${m.name}` });
//     const f = { brandId: b.id, modelId: m.id, variantId: v.id, manufacturingYear: r.manufacturing_year, registrationYear: r.registration_year, registrationNumber: r.registration_number, kmDriven: r.km_driven, ownershipCount: r.ownership, colour: r.colour, insuranceType: r.insurance_type, insuranceValidUntil: r.insurance_valid_until || undefined, expectedPrice: r.expected_price, city: r.city, description: r.description };
//     const ok = submitSchema.safeParse(f, { errorMap: friendlyErrors as never }); if (!ok.success) return void errors.push({ line, message: ok.error.issues[0].message });
//     drafts.push({ userId, vehicleId: randomUUID(), data: { ...ok.data, photos: [], documents: [] } });
//   });
//   if (drafts.length) await db.insert(vehicleDrafts).values(drafts);
//   return { totalRows: data.length, created: drafts.length, errors };
// }
// const ids = z.array(z.string().uuid()).min(1, "Select at least one listing").max(100);
// export async function bulkWithdraw(userId: string, input: unknown) {
//   const list = ids.parse(input); let withdrawn = 0, skipped = 0;
//   for (const id of list) { try { await withdrawVehicle(userId, id); withdrawn++; } catch { skipped++; } }
//   return { withdrawn, skipped };
// }



import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/api";
import { rateLimit } from "@/lib/ratelimit";
import { parseCsv, toCsv } from "@/lib/csv";
import { listOwnerVehicles, withdrawVehicle } from "@/modules/vehicles/vehicles.owner";
import { submitSchema } from "@/modules/sell/sell.validation";
import { brands, carModels, carVariants, vehicleDrafts } from "@/db/schema";

export const MAX_IMPORT_ROWS = 100, MAX_IMPORT_BYTES = 200_000;
export const IMPORT_COLUMNS = [
  "brand",
  "model",
  "variant",
  "manufacturing_year",
  "registration_year",
  "registration_number",
  "km_driven",
  "ownership",
  "colour",
  "insurance_type",
  "insurance_valid_until",
  "expected_price",
  "city",
  "description",
];
export const IMPORT_TEMPLATE = toCsv([
  IMPORT_COLUMNS,
  [
    "Honda",
    "City",
    "VX CVT",
    2021,
    2021,
    "HR05AB1234",
    34000,
    1,
    "white",
    "comprehensive",
    "2027-03-31",
    985000,
    "Chandigarh",
    "Single owner, full service history",
  ],
]);

export async function exportInventoryCsv(userId: string) {
  const rows = await listOwnerVehicles(userId);
  return toCsv([
    [
      "id",
      "brand",
      "model",
      "variant",
      "year",
      "status",
      "price_inr",
      "views",
      "purchase_requests",
      "test_drives",
      "created",
    ],
    ...rows.map((r) => [
      r.id,
      r.brand,
      r.model,
      r.variant,
      r.year,
      r.status,
      Number(r.price),
      r.views,
      r.requests,
      r.drives,
      r.createdAt.toISOString().slice(0, 10),
    ]),
  ]);
}

export interface ImportResult {
  totalRows: number;
  created: number;
  errors: { line: number; message: string }[];
}

/** Creates one DRAFT per valid row (photos and documents are added afterwards in the normal wizard). Invalid rows are reported with their line number and skipped. */
export async function importDrafts(userId: string, text: string): Promise<ImportResult> {
  if (text.length > MAX_IMPORT_BYTES) {
    throw new HttpError(413, "That file is too large (200 KB maximum)");
  }
  await rateLimit(`import:${userId}`, 5, 86400, "Daily import limit reached");
  const table = parseCsv(text);
  if (table.length < 2) {
    throw new HttpError(422, "The file needs a header row and at least one car");
  }
  const head = table[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  const missing = ["brand", "model", "variant"].filter((c) => !head.includes(c));
  if (missing.length) {
    throw new HttpError(422, `Missing column: ${missing.join(", ")}`);
  }
  const data = table.slice(1);
  if (data.length > MAX_IMPORT_ROWS) {
    throw new HttpError(422, `Too many rows (maximum ${MAX_IMPORT_ROWS} per import)`);
  }

  const [bs, ms, vs] = await Promise.all([
    db.select().from(brands),
    db.select().from(carModels),
    db.select().from(carVariants),
  ]);

  const errors: ImportResult["errors"] = [];
  const drafts: { userId: string; vehicleId: string; data: Record<string, unknown> }[] = [];

  data.forEach((cells, i) => {
    const line = i + 2;
    const r: Record<string, string> = {};
    head.forEach((h, k) => (r[h] = (cells[k] ?? "").trim()));

    const b = bs.find((x) => x.name.toLowerCase() === r.brand.toLowerCase());
    if (!b) return void errors.push({ line, message: `Unknown brand "${r.brand}"` });

    const m = ms.find((x) => x.brandId === b.id && x.name.toLowerCase() === r.model.toLowerCase());
    if (!m) return void errors.push({ line, message: `Unknown model "${r.model}" for ${b.name}` });

    const v = vs.find((x) => x.modelId === m.id && x.name.toLowerCase() === r.variant.toLowerCase());
    if (!v) return void errors.push({ line, message: `Unknown variant "${r.variant}" for ${b.name} ${m.name}` });

    const f = {
      brandId: b.id,
      modelId: m.id,
      variantId: v.id,
      manufacturingYear: r.manufacturing_year,
      registrationYear: r.registration_year,
      registrationNumber: r.registration_number,
      kmDriven: r.km_driven,
      ownershipCount: r.ownership,
      colour: r.colour,
      insuranceType: r.insurance_type,
      insuranceValidUntil: r.insurance_valid_until || undefined,
      expectedPrice: r.expected_price,
      city: r.city,
      description: r.description,
    };

    const ok = submitSchema.safeParse(f);
    if (!ok.success) {
      return void errors.push({
        line,
        message: ok.error.issues[0]?.message ?? "Invalid row data",
      });
    }

    drafts.push({
      userId,
      vehicleId: randomUUID(),
      data: { ...ok.data, photos: [], documents: [] },
    });
  });

  if (drafts.length) await db.insert(vehicleDrafts).values(drafts);
  return { totalRows: data.length, created: drafts.length, errors };
}

const ids = z.array(z.string().uuid()).min(1, "Select at least one listing").max(100);

export async function bulkWithdraw(userId: string, input: unknown) {
  const list = ids.parse(input);
  let withdrawn = 0, skipped = 0;
  for (const id of list) {
    try {
      await withdrawVehicle(userId, id);
      withdrawn++;
    } catch {
      skipped++;
    }
  }
  return { withdrawn, skipped };
}