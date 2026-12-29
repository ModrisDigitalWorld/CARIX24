export type PurchaseStatus = "new" | "assigned" | "in_progress" | "completed" | "cancelled";
export const PURCHASE_TRANSITIONS: Record<PurchaseStatus, PurchaseStatus[]> = { new: ["assigned", "in_progress", "cancelled"], assigned: ["in_progress", "completed", "cancelled"], in_progress: ["completed", "cancelled"], completed: [], cancelled: [] };
export const canMovePurchase = (from: PurchaseStatus, to: PurchaseStatus) => PURCHASE_TRANSITIONS[from]?.includes(to) ?? false;
