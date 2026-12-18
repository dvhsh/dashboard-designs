/**
 * @file security-headers.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Security headers for every response: pages and routes through next.config.ts, and the proxy's own redirects.
 * @whererun [SHARED]
 */

import { CSP_EXTRA, type CspExtra } from "./csp-extra";

/** A response header as next.config's `headers()` takes it. */
export type Header = { key: string; value: string };

/** " a b" for a list of sources, "" for none. */
const more = (sources: string[]): string => sources.map((s) => ` ${s}`).join("");

/**
 * The CSP. Static on purpose: Cache Components prerender pages, and a nonce would force every
 * page to render per request, so the inline bootstrap scripts are allowed with 'unsafe-inline'.
 * Everything else stays locked down. Development adds 'unsafe-eval' for React's debug tooling.
 * @param dev True under `next dev`.
 * @param extra Sources a tier adds, such as a captcha provider's.
 */
export const contentSecurityPolicy = (dev: boolean, extra: CspExtra = CSP_EXTRA): string =>
  [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}${more(extra.script)}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${more(extra.connect)}`,
    ...(extra.frame.length ? [`frame-src ${extra.frame.join(" ")}`] : []),
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join("; ");

/**
 * Every header a response carries. Dashboards are private, so search engines are told to stay
 * out; drop `X-Robots-Tag` for an app with public pages.
 * @param dev True under `next dev`.
 */
export const securityHeaders = (dev: boolean): Header[] => [
  { key: "Content-Security-Policy", value: contentSecurityPolicy(dev) },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];
