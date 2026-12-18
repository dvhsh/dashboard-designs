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
 * The one header the client IP is read from: CF-Connecting-IP on Workers (Cloudflare's edge sets
 * it and a caller cannot), else `trusted` (TRUSTED_IP_HEADER, default X-Real-IP, which Traefik on
 * Coolify overwrites). better-auth's own rate limits read the same header.
 * @param onWorkers Whether this runs on Cloudflare Workers; detected by default.
 * @param trusted The header the proxy overwrites.
 * @returns A lower-case header name.
 */
export const clientIpHeader = (
  onWorkers: boolean = isWorkers(),
  trusted: string = process.env.TRUSTED_IP_HEADER?.toLowerCase() || "x-real-ip",
): string => (onWorkers ? "cf-connecting-ip" : trusted);

/**
 * The caller's IP, from the one header the reverse proxy in front of the app sets
 * ({@link clientIpHeader}). Every other header is client-supplied and ignored. For
 * X-Forwarded-For, the last hop (the one the proxy appended) is used. Never key authorization on it.
 * @param headers Request headers.
 * @param onWorkers Whether this runs on Cloudflare Workers; detected by default.
 * @param trusted The header the proxy overwrites.
 * @returns The IP, or "unknown" (all unknown callers share one bucket).
 */
export const clientIp = (
  headers: Headers,
  onWorkers: boolean = isWorkers(),
  trusted?: string,
): string =>
  headers.get(clientIpHeader(onWorkers, trusted))?.split(",").at(-1)?.trim() || "unknown";
