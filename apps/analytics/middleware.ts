import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const hasRefresh = req.cookies.has("analyticsRefreshToken");
  const isLogin = req.nextUrl.pathname.startsWith("/login");
  if (!hasRefresh && !isLogin) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  if (hasRefresh && isLogin) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/dashboard/:path*", "/login"] };