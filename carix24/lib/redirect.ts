export type WebRole = "buyer" | "seller" | "dealer";
/** Only same-site relative paths are allowed as post-login targets (prevents open redirects). */
export const safeNext = (n: string | null | undefined, fallback = "/") => (n && /^\/(?![\/\\])[\w\-./?=&%#]*$/.test(n) ? n : fallback);
export const homeFor = (role: string) => (role === "seller" ? "/seller/dashboard" : role === "dealer" ? "/dealer/dashboard" : "/dashboard");
export const SESSION_COOKIE = "carix24_session";
