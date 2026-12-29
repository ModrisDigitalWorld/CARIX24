export type VehicleStatus = "draft" | "pending" | "under_review" | "correction_requested" | "approved" | "rejected" | "published" | "sold" | "inactive";
export const TRANSITIONS: Record<VehicleStatus, VehicleStatus[]> = {
  draft: [], pending: ["under_review", "published", "rejected", "correction_requested"], under_review: ["published", "rejected", "correction_requested"],
  correction_requested: ["under_review", "rejected"], approved: ["published", "inactive"], published: ["sold", "inactive"], rejected: ["under_review"], inactive: ["published"], sold: []
};
export const canTransition = (from: VehicleStatus, to: VehicleStatus) => TRANSITIONS[from]?.includes(to) ?? false;
