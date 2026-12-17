/**
 * @file proxy.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Cookie-only gate: a page visit without a session cookie goes to sign-in. Pages and routes still check the session and permissions themselves.
 * @whererun [SERVER]
 */

import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";
import { securityHeaders } from "@/constants/security-headers";
import { isPublicPath } from "@/lib/auth/public-paths";
import { safeNext } from "@/utils/safe-next";

/**
 * Lets public paths and requests with a session cookie through; redirects the rest to
 * `/sign-in?next=<path>`. The cookie is not verified here, so this is a convenience, never the
 * security boundary: `requirePageUser` and `defineRoute` are.
 * @param request The incoming request.
 */
export const proxy = (request: NextRequest): NextResponse => {
  const { pathname, search } = request.nextUrl;
  if (isPublicPath(pathname) || getSessionCookie(request)) return NextResponse.next();
  const url = new URL("/sign-in", request.url);
  url.searchParams.set("next", safeNext(pathname + search));
  const res = NextResponse.redirect(url);
  for (const { key, value } of securityHeaders(process.env.NODE_ENV === "development"))
    res.headers.set(key, value);
  return res;
};

/** Static assets never reach the proxy. */
export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|txt)$).*)"],
};
