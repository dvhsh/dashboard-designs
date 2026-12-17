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
  test("X-Real-IP, then the last X-Forwarded-For hop (the one the proxy added), then unknown", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "6.6.6.6, 1.1.1.1 " }))).toBe("1.1.1.1");
    expect(
      clientIp(new Headers({ "x-real-ip": "2.2.2.2", "x-forwarded-for": "6.6.6.6, 1.1.1.1" })),
    ).toBe("2.2.2.2");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});
