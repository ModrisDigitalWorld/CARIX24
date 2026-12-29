import { z } from "zod";
import { buildSlot } from "./bookings.rules";
export const bookingBody = z.object({ vehicleId: z.string().uuid(), date: z.string(), slot: z.coerce.number().int() })
  .superRefine((v, ctx) => { try { buildSlot(v.date, v.slot); } catch (e) { ctx.addIssue({ code: "custom", path: ["date"], message: (e as Error).message }); } });
export const purchaseBody = z.object({
  vehicleId: z.string().uuid(),
  offeredPrice: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().positive("Offer must be positive").max(1e9).optional()),
  note: z.string().trim().max(500, "Keep the note under 500 characters").optional().transform((v) => v || undefined)
});
export type BookingInput = z.infer<typeof bookingBody>; export type PurchaseInput = z.infer<typeof purchaseBody>;
