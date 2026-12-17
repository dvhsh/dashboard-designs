/**
 * @file client-ip.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The client's IP for rate-limit subjects. Trusts the proxy's forwarding headers.
 * @whererun [SERVER]
 */

/** True inside the Workers runtime, which names itself in navigator.userAgent. */
const isWorkers = (): boolean => globalThis.navigator?.userAgent === "Cloudflare-Workers";

/**
 * The caller's IP, as seen by the reverse proxy in front of the app.
 * Uses X-Real-IP, else the last X-Forwarded-For entry (the one the proxy appended; earlier
 * entries are client-supplied). Behind more than one proxy, set X-Real-IP at the edge.
 * Never key authorization on it.
 * On Workers, CF-Connecting-IP comes first: Cloudflare's edge sets it and a caller cannot.
 * Off Workers it is ignored, because there a caller could send it.
 * @param headers Request headers.
 * @param onWorkers Whether this runs on Cloudflare Workers; detected by default.
 * @returns The IP, or "unknown" (all unknown callers share one bucket).
 */
export const clientIp = (headers: Headers, onWorkers: boolean = isWorkers()): string =>
  (onWorkers ? headers.get("cf-connecting-ip")?.trim() : undefined) ||
  headers.get("x-real-ip")?.trim() ||
  headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
  "unknown";
