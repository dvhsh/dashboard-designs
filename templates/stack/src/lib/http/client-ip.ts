/**
 * @file client-ip.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The client's IP for rate-limit subjects. Trusts the proxy's forwarding headers.
 * @whererun [SERVER]
 */

/**
 * The caller's IP, as seen by the reverse proxy in front of the app.
 * Uses X-Real-IP, else the last X-Forwarded-For entry (the one the proxy appended; earlier
 * entries are client-supplied). Behind more than one proxy, set X-Real-IP at the edge.
 * Never key authorization on it.
 * @param headers Request headers.
 * @returns The IP, or "unknown" (all unknown callers share one bucket).
 */
export const clientIp = (headers: Headers): string =>
  headers.get("x-real-ip")?.trim() ||
  headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
  "unknown";
