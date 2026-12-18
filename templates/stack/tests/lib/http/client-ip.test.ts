/**
 * @file client-ip.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Client IP comes from the proxy headers, first hop first.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { clientIp } from "@/lib/http/client-ip";

describe("clientIp", () => {
  test("X-Real-IP by default (the proxy overwrites it), else unknown", () => {
    expect(
      clientIp(
        new Headers({ "x-real-ip": "2.2.2.2", "x-forwarded-for": "6.6.6.6, 1.1.1.1" }),
        false,
      ),
    ).toBe("2.2.2.2");
    expect(clientIp(new Headers(), false)).toBe("unknown");
  });

  test("on Workers, CF-Connecting-IP (set by Cloudflare's edge) comes first", () => {
    const headers = new Headers({ "cf-connecting-ip": "3.3.3.3", "x-real-ip": "2.2.2.2" });
    expect(clientIp(headers, true)).toBe("3.3.3.3");
    expect(clientIp(headers, false)).toBe("2.2.2.2");
  });

  test("off Workers only the one trusted header counts: a forged X-Forwarded-For or other header is ignored", () => {
    const forged = new Headers({ "x-forwarded-for": "6.6.6.6", "x-client-ip": "7.7.7.7" });
    expect(clientIp(forged, false)).toBe("unknown");
    expect(
      clientIp(new Headers({ "x-forwarded-for": "6.6.6.6, 1.1.1.1" }), false, "x-forwarded-for"),
    ).toBe("1.1.1.1");
    expect(clientIp(new Headers({ "x-real-ip": "2.2.2.2" }), false, "x-forwarded-for")).toBe(
      "unknown",
    );
  });
});
