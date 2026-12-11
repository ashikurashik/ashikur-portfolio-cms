import { NextResponse, type NextRequest } from "next/server";
// Keep Edge-safe: do not import lib/auth here (it uses crypto/fs/bcrypt).
const SESSION_COOKIE = "admin_session";

// First gate only: requires the session cookie to be present on /admin.
// The real check (token exists + not expired in the DB) happens in every
// admin API route and in app/admin/page.tsx.
export function middleware(req: NextRequest) {
  const p = req.nextUrl.pathname;
  if (p === "/admin/login" || p === "/admin/setup") return NextResponse.next();
  if (!req.cookies.get(SESSION_COOKIE)?.value) {
    return NextResponse.redirect(new URL("/admin/login", req.url));
  }
  return NextResponse.next();
}
export const config = { matcher: ["/admin/:path*"] };
