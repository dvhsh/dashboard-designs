/**
 * @file rate-limit.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Fixed-window limiter: counts per subject, resets per window, fails open, sends RateLimit headers.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { createRateLimiter } from "@/lib/http/rate-limit";
import { type Kv, memoryKv } from "@/lib/kv";

const rule = { scope: "login", limit: 2, windowSeconds: 60 };

describe("createRateLimiter", () => {
  test("allows up to the limit per subject, then refuses with 429 headers", async () => {
    let now = 0;
    const limiter = createRateLimiter({ kv: memoryKv(() => now), now: () => now });
    expect(await limiter.refuseOverLimit(rule, "a")).toBeNull();
    expect((await limiter.hit(rule, "a")).remaining).toBe(0);
    expect(await limiter.refuseOverLimit(rule, "b")).toBeNull();
    now = 15_000;
    const res = await limiter.refuseOverLimit(rule, "a");
    expect(res?.status).toBe(429);
    expect(res?.headers.get("retry-after")).toBe("45");
    expect(res?.headers.get("ratelimit-limit")).toBe("2");
    expect(res?.headers.get("cache-control")).toBe("no-store");
  });

  test("a new window starts a new count", async () => {
    let now = 0;
    const limiter = createRateLimiter({ kv: memoryKv(() => now), now: () => now });
    await limiter.hit(rule, "a", 2);
    expect((await limiter.hit(rule, "a")).allowed).toBe(false);
    now = 60_000;
    expect((await limiter.hit(rule, "a")).allowed).toBe(true);
  });

  test("fails open and reports when the store is down", async () => {
    const onError = vi.fn();
    const broken = {
      incrBy: async () => Promise.reject(new Error("ECONNREFUSED")),
    } as unknown as Kv;
    const limiter = createRateLimiter({ kv: broken, onError });
    expect((await limiter.hit(rule, "a")).allowed).toBe(true);
    expect(onError).toHaveBeenCalledWith(expect.any(Error), rule);
  });
});
