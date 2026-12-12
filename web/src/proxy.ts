import { NextResponse } from "next/server";
import { auth } from "@/auth";

// First line of defence. Pages check the session and role again themselves
// (see src/lib/session.ts), so a mistake in this matcher doesn't open anything.
export const proxy = auth((req) => {
  if (!req.auth) {
    const url = new URL("/signin", req.nextUrl.origin);
    url.searchParams.set("callbackUrl", req.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  // Set the 403 status here: the page streams, so by the time it calls
  // forbidden() the status line has already been sent.
  if (req.nextUrl.pathname.startsWith("/admin") && req.auth.user.role !== "admin") {
    return NextResponse.rewrite(req.nextUrl, { status: 403 });
  }
});

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*"],
};
