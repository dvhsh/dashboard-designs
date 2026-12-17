/**
 * @file client-ip.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The client's IP for rate-limit subjects. Trusts the proxy's forwarding headers.
 * @whererun [SERVER]
 */

/**
 * The caller's IP, as set by the reverse proxy in front of the app.
 * Only safe behind a proxy that overwrites X-Forwarded-For; never key authorization on it.
 * @param headers Request headers.
 * @returns The IP, or "unknown" (all unknown callers share one bucket).
 */
export const clientIp = (headers: Headers): string =>
  headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
  headers.get("x-real-ip")?.trim() ||
  "unknown";
