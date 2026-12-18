/**
 * @file device.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The devices list names a browser and system from the user agent, and hides addresses that say nothing (all zeros, empty).
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { describeDevice, displayIp } from "@/lib/auth/device";

const UA = {
  chromeMac:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  edgeWin:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
  safariIphone:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  firefoxLinux: "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0",
  chromeAndroid:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  headless:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36",
  opera:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 OPR/115.0.0.0",
  firefoxIos:
    "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/133.0 Mobile/15E148 Safari/605.1.15",
};

describe("describeDevice", () => {
  test.each([
    [UA.chromeMac, { browser: "Chrome", os: "macOS" }],
    [UA.edgeWin, { browser: "Edge", os: "Windows" }],
    [UA.safariIphone, { browser: "Safari", os: "iOS" }],
    [UA.firefoxLinux, { browser: "Firefox", os: "Linux" }],
    [UA.chromeAndroid, { browser: "Chrome", os: "Android" }],
    [UA.headless, { browser: "Chrome", os: "macOS" }],
    [UA.opera, { browser: "Opera", os: "Windows" }],
    [UA.firefoxIos, { browser: "Firefox", os: "iPadOS" }],
  ])("%s", (ua, expected) => {
    expect(describeDevice(ua)).toEqual(expected);
  });

  test("an unknown or missing agent names nothing", () => {
    expect(describeDevice("curl/8.4.0")).toEqual({});
    expect(describeDevice(null)).toEqual({});
  });
});

describe("displayIp", () => {
  test("keeps real addresses and unwraps IPv4 in IPv6", () => {
    expect(displayIp("203.0.113.9")).toBe("203.0.113.9");
    expect(displayIp("2001:db8::1")).toBe("2001:db8::1");
    expect(displayIp("::ffff:203.0.113.9")).toBe("203.0.113.9");
  });

  test("hides empty and all-zero addresses", () => {
    for (const ip of [null, "", "::", "0.0.0.0", "0000:0000:0000:0000:0000:0000:0000:0000", "::0"])
      expect(displayIp(ip)).toBeNull();
  });
});
