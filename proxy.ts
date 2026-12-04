import { NextRequest, NextResponse } from "next/server";

import { AUTH_TOKEN_COOKIE } from "@/config/auth";

export function proxy(request: NextRequest) {
  const hasToken = request.cookies.has(AUTH_TOKEN_COOKIE);

  if (request.nextUrl.pathname.startsWith("/admin") && !hasToken) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/login"],
};
