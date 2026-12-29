import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { SESSION_COOKIE, homeFor } from "@/lib/redirect";

/** Coarse gate only (signature + role claim). Pages still call requireUser(), which checks the database. */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  let role: string | undefined;
  if (token && process.env.JWT_SECRET) { try { role = (await jwtVerify(token, new TextEncoder().encode(process.env.JWT_SECRET), { audience: "web" })).payload.role as string; } catch { /* invalid or expired */ } }
  if (!role) return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(pathname)}`, req.url));
  if (pathname.startsWith("/seller") && role !== "seller") return NextResponse.redirect(new URL(homeFor(role), req.url));
  if (pathname.startsWith("/dealer") && role !== "dealer") return NextResponse.redirect(new URL(homeFor(role), req.url));
  return NextResponse.next();
}
export const config = { matcher: ["/dashboard/:path*", "/seller/:path*", "/dealer/:path*", "/verify-phone", "/sell-car/new", "/notifications", "/support/:path*"] };
