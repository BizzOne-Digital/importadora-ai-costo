import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic gate only: redirects visitors without a session cookie away from
 * private areas. Real authorization (session lookup + role check) happens in
 * every admin layout, page and API route on the server.
 */
export function proxy(req: NextRequest) {
  const hasSession = req.cookies.has("iac_session");
  const { pathname, search } = req.nextUrl;
  if (!hasSession && (pathname.startsWith("/admin") || pathname.startsWith("/account"))) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/account/:path*"] };
