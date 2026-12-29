import { z } from "zod";
export const adminListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(100).optional(),
  status: z.enum(["draft", "pending", "under_review", "correction_requested", "approved", "rejected", "published", "sold", "inactive"]).optional()
});
export const adminStatusBody = z.object({ status: z.enum(["under_review", "correction_requested", "rejected", "published", "sold", "inactive"]), note: z.string().max(500).optional() });
