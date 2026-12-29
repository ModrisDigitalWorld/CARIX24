export const WEB_ROLES = ["buyer", "seller", "dealer"] as const;
export const SYSTEM_ROLES = ["super_admin", "admin", "staff", ...WEB_ROLES] as const;
/** Any role that is not a customer role grants staff-level (admin panel) access; what it can DO is decided by its permissions. */
export const isStaffRole = (r: string) => r !== "none" && !(WEB_ROLES as readonly string[]).includes(r);
