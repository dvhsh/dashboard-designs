/**
 * @file public-paths.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Paths the proxy lets through without a session cookie, each with its reason.
 * @whererun [SHARED]
 */

/** Exact paths, or prefixes matched at a `/` boundary. */
export const PUBLIC_PATHS: readonly string[] = [
  // Where signed-out visitors are sent; gating them would loop.
  "/sign-in",
  "/register",
  // Password reset: the visitor cannot sign in.
  "/forgot-password",
  "/reset-password",
  // Passkey recovery: the visitor lost their way in.
  "/lost-passkey",
  "/add-passkey",
  // The two-factor code comes before the session exists.
  "/verify-2fa",
  // Invite links: the visitor has no account yet.
  "/invite",
  // The accessibility statement: anyone, signed in or not, must be able to read it.
  "/accessibility",
  // defineRoute authenticates every route itself, and API-key callers send no cookie.
  "/api",
  // Browsers fetch the manifest, the service worker and the icon without credentials;
  // a redirect here silently breaks install. None of them carries anything private.
  "/manifest.webmanifest",
  "/sw.js",
  "/icon.svg",
  "/favicon.ico",
];

/**
 * True when the proxy should not ask for a session.
 * @param pathname The request's path, without query.
 */
export const isPublicPath = (pathname: string): boolean =>
  PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
