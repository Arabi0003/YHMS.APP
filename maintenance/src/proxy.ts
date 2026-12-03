import { NextRequest, NextResponse } from "next/server";

// Cheap first gate only: no session cookie -> /login. Real verification (expiry, revocation, MFA, role) is
// enforced server-side by requireStaff()/requirePending() in every page and API route.
export function proxy(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith("/console") && !req.cookies.get("hm_session")) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  return NextResponse.next();
}
export const config = { matcher: ["/console/:path*"] };
