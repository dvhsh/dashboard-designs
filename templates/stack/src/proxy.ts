/**
 * @file proxy.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Locale routing, then the cookie-only gate: a page visit without a session cookie goes to
 *   sign-in in the visitor's locale. Pages and routes still check the session and permissions themselves.
 * @whererun [SERVER]
 */

import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { securityHeaders } from "@/constants/security-headers";
import { localePath, routing, stripLocale } from "@/i18n/routing";
import { isPublicPath } from "@/lib/auth/public-paths";
import { safeNext } from "@/utils/safe-next";

const intl = createMiddleware(routing);

/**
 * Set the headers next.config sets; redirects from the proxy skip next.config.
 * @param res The redirect.
 * @returns The same response.
 */
const withHeaders = (res: NextResponse): NextResponse => {
  for (const { key, value } of securityHeaders(process.env.NODE_ENV === "development"))
    res.headers.set(key, value);
  return res;
};

/**
 * Route the locale, then send a signed-out visit to a private page to sign-in.
 * @param request The incoming request.
 * @returns A pass or rewrite from next-intl, or a redirect.
 */
export const proxy = (request: NextRequest): NextResponse => {
  const res = intl(request);
  if (res.headers.has("location")) return withHeaders(res);
  const { pathname, search } = request.nextUrl;
  const { locale, path } = stripLocale(pathname);
  if (isPublicPath(path) || getSessionCookie(request)) return res;
  const url = new URL(localePath(locale, "/sign-in"), request.url);
  // next is locale-free: sign-in is already in the locale, and its redirect adds the prefix back.
  url.searchParams.set("next", safeNext(path + search));
  return withHeaders(NextResponse.redirect(url));
};

/** API routes, Next internals and files with an extension never reach the proxy. */
export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
