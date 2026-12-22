/**
 * @file limiter.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A rate limiter whose clock stands still. Windows follow the wall clock, so on a real one a slow run can cross into the next window halfway and never reach the limit.
 * @whererun [SERVER]
 */

import { createRateLimiter, type RateLimiter } from "@/lib/http/rate-limit";
import { memoryKv } from "@/lib/kv";

const now = () => 0;

/** An empty in-memory limiter that stays in one window. */
export const frozenLimiter = (): RateLimiter => createRateLimiter({ kv: memoryKv(now), now });
