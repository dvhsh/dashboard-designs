/**
 * @file bearer.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Bearer guard: 503 unconfigured, 401 wrong or missing, 429 after repeated failures.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { bearerToken, refuseWithoutBearer, sameSecret } from "@/lib/http/bearer";
import { createRateLimiter } from "@/lib/http/rate-limit";
import { memoryKv } from "@/lib/kv";

const SECRET = "s".repeat(32);
const req = (auth?: string) =>
  new Request("http://x.test/api/cron", {
    headers: { ...(auth ? { authorization: auth } : {}), "x-forwarded-for": "9.9.9.9" },
  });

describe("bearer", () => {
  test("reads the token and compares any lengths safely", () => {
    expect(bearerToken(new Headers({ authorization: "Bearer abc" }))).toBe("abc");
    expect(bearerToken(new Headers({ authorization: "Bearer " }))).toBeNull();
    expect(bearerToken(new Headers({ authorization: "Basic abc" }))).toBeNull();
    expect(sameSecret("a", "a")).toBe(true);
    expect(sameSecret("a", "ab")).toBe(false);
  });

  test("503 when no secret is configured", async () => {
    expect(
      (await refuseWithoutBearer(req(`Bearer ${SECRET}`), { secret: undefined }))?.status,
    ).toBe(503);
  });

  test("passes the right secret, 401s the rest", async () => {
    expect(await refuseWithoutBearer(req(`Bearer ${SECRET}`), { secret: SECRET })).toBeNull();
    expect((await refuseWithoutBearer(req("Bearer nope"), { secret: SECRET }))?.status).toBe(401);
    expect((await refuseWithoutBearer(req(), { secret: SECRET }))?.status).toBe(401);
  });

  test("throttles repeated failures per IP", async () => {
    const failures = {
      limiter: createRateLimiter({ kv: memoryKv() }),
      rule: { scope: "cron-fail", limit: 1, windowSeconds: 60 },
    };
    expect((await refuseWithoutBearer(req("Bearer x"), { secret: SECRET, failures }))?.status).toBe(
      401,
    );
    expect((await refuseWithoutBearer(req("Bearer x"), { secret: SECRET, failures }))?.status).toBe(
      429,
    );
  });
});
