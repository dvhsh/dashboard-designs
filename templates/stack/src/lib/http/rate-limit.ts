/**
 * @file rate-limit.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Fixed-window rate limiter on the Kv. Fails open and sends IETF RateLimit headers.
 * @whererun [SERVER]
 */

import { jsonError, noStore, withHeaders } from "@/lib/http/respond";
import type { Kv } from "@/lib/kv";

/** A named limit: `limit` hits per `windowSeconds` for each subject. */
export type RateLimitRule = { scope: string; limit: number; windowSeconds: number };

/** The outcome of one hit. */
export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetSeconds: number;
};

/** Seconds a counter outlives its window, so a slow clock never resets it early. */
const GRACE_SECONDS = 5;

/**
 * The window holding `nowMs`.
 * @param rule The limit.
 * @param nowMs Current time.
 */
export const windowFor = (rule: RateLimitRule, nowMs: number) => {
  const size = rule.windowSeconds * 1000;
  const start = Math.floor(nowMs / size) * size;
  return { start, resetSeconds: Math.ceil((start + size - nowMs) / 1000) };
};

/**
 * `RateLimit-*` headers, plus `Retry-After` when refused.
 * @param result A hit's outcome.
 */
export const rateLimitHeaders = (result: RateLimitResult): Record<string, string> => ({
  "RateLimit-Limit": String(result.limit),
  "RateLimit-Remaining": String(result.remaining),
  "RateLimit-Reset": String(result.resetSeconds),
  ...(result.allowed ? {} : { "Retry-After": String(result.resetSeconds) }),
});

/**
 * The 429 response for a refused hit.
 * @param result A refused hit.
 */
export const tooManyRequests = (result: RateLimitResult): Response =>
  noStore(withHeaders(jsonError("RATE_LIMITED"), rateLimitHeaders(result)));

/** Options for {@link createRateLimiter}. */
export type RateLimiterOptions = {
  kv: Kv;
  now?: () => number;
  /** Called when the store fails; the hit is allowed. Wire this to the logger. */
  onError?: (error: unknown, rule: RateLimitRule) => void;
};

/** Counts hits per rule and subject. */
export type RateLimiter = {
  hit: (rule: RateLimitRule, subject: string, cost?: number) => Promise<RateLimitResult>;
  /** A 429 response when over the limit, else null. */
  refuseOverLimit: (
    rule: RateLimitRule,
    subject: string,
    cost?: number,
  ) => Promise<Response | null>;
};

/**
 * A rate limiter. A store outage lets traffic through rather than taking the app down.
 * @param options Store, clock and error hook.
 */
export const createRateLimiter = ({
  kv,
  now = Date.now,
  onError = () => {},
}: RateLimiterOptions): RateLimiter => {
  const hit = async (rule: RateLimitRule, subject: string, cost = 1) => {
    const nowMs = now();
    const { start, resetSeconds } = windowFor(rule, nowMs);
    const base = { allowed: true, limit: rule.limit, remaining: rule.limit, resetSeconds };
    try {
      const count = await kv.incrBy(
        `rl:${rule.scope}:${subject}:${start / 1000}`,
        cost,
        rule.windowSeconds + GRACE_SECONDS,
      );
      return { ...base, allowed: count <= rule.limit, remaining: Math.max(0, rule.limit - count) };
    } catch (error) {
      // Fail open: a Redis outage must not lock every user out. onError reports it.
      onError(error, rule);
      return base;
    }
  };
  return {
    hit,
    refuseOverLimit: async (rule, subject, cost) => {
      const result = await hit(rule, subject, cost);
      return result.allowed ? null : tooManyRequests(result);
    },
  };
};
