/**
 * @file public-paths.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Which paths the proxy lets through without a session cookie.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { isPublicPath } from "@/lib/auth/public-paths";

describe("isPublicPath", () => {
  test("sign-in, register, password reset, invites, the service worker, the manifest and every API route are public", () => {
    for (const path of [
      "/sign-in",
      "/register",
      "/forgot-password",
      "/reset-password",
      "/invite/abc",
      "/sw.js",
      "/manifest.webmanifest",
      "/api/metrics",
      "/accessibility",
    ])
      expect(isPublicPath(path)).toBe(true);
  });

  test("a prefix match needs a segment boundary", () => {
    expect(isPublicPath("/sign-inx")).toBe(false);
    expect(isPublicPath("/apis")).toBe(false);
    expect(isPublicPath("/")).toBe(false);
  });
});
