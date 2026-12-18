/**
 * @file auth.ip.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description better-auth's rate limits key on the same trusted IP header as the app's, never a
 *   caller-supplied X-Forwarded-For.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { testAuth } from "../../_helpers/test-auth";

afterEach(() => vi.unstubAllEnvs());

/** The headers better-auth reads a client IP from. */
const ipHeaders = (): string[] | undefined =>
  testAuth().options.advanced?.ipAddress?.ipAddressHeaders;

describe("better-auth client IP", () => {
  test("off Workers, only TRUSTED_IP_HEADER (default X-Real-IP), not X-Forwarded-For", () => {
    expect(ipHeaders()).toEqual(["x-real-ip"]);
    vi.stubEnv("TRUSTED_IP_HEADER", "X-Client-IP");
    expect(ipHeaders()).toEqual(["x-client-ip"]);
  });

  test("on Workers, CF-Connecting-IP, which Cloudflare's edge sets", () => {
    vi.stubGlobal("navigator", { userAgent: "Cloudflare-Workers" });
    try {
      expect(ipHeaders()).toEqual(["cf-connecting-ip"]);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
