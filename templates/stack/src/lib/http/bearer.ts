/**
 * @file bearer.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Bearer-secret guard for cron and service routes: constant-time, 503 when unset, throttled failures.
 * @whererun [SERVER]
 */

import { createHash, timingSafeEqual } from "node:crypto";
import { clientIp } from "@/lib/http/client-ip";
import type { RateLimiter, RateLimitRule } from "@/lib/http/rate-limit";
import { tooManyRequests } from "@/lib/http/rate-limit";
import { jsonError, noStore } from "@/lib/http/respond";

const PREFIX = "Bearer ";

const digest = (value: string): Buffer => createHash("sha256").update(value, "utf8").digest();

/**
 * Compare secrets in constant time, whatever their lengths.
 * @param given Secret from the request.
 * @param secret Configured secret.
 */
export const sameSecret = (given: string, secret: string): boolean =>
  timingSafeEqual(digest(given), digest(secret));

/**
 * The token from `Authorization: Bearer <token>`, or null.
 * @param headers Request headers.
 */
export const bearerToken = (headers: Headers): string | null => {
  const header = headers.get("authorization") ?? "";
  return header.startsWith(PREFIX) && header.length > PREFIX.length
    ? header.slice(PREFIX.length)
    : null;
};

/** Options for {@link refuseWithoutBearer}. */
export type BearerOptions = {
  /** The configured secret, e.g. env.CRON_SECRET. Unset answers 503. */
  secret: string | undefined;
  /** Throttle failed attempts per client IP. */
  failures?: { limiter: Pick<RateLimiter, "hit">; rule: RateLimitRule };
};

/**
 * A 503, 401 or 429 response unless the request carries the secret, else null.
 * @param request Incoming request.
 * @param options Secret and failure throttle.
 */
export const refuseWithoutBearer = async (
  request: Request,
  { secret, failures }: BearerOptions,
): Promise<Response | null> => {
  if (!secret) return noStore(jsonError("NOT_CONFIGURED"));
  const given = bearerToken(request.headers);
  if (given !== null && sameSecret(given, secret)) return null;
  if (failures) {
    const result = await failures.limiter.hit(failures.rule, clientIp(request.headers));
    if (!result.allowed) return tooManyRequests(result);
  }
  return noStore(jsonError("UNAUTHORIZED", "Not authorized."));
};
