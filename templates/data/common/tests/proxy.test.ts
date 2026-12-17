/**
 * @file proxy.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The cookie-only gate: signed-out page visits go to sign-in, everything else passes.
 * @whererun [SERVER]
 */

import { NextRequest } from "next/server";
import { describe, expect, test } from "vitest";
import { securityHeaders } from "@/constants/security-headers";
import { proxy } from "@/proxy";

const request = (path: string, cookie?: string) =>
  new NextRequest(`http://localhost:3000${path}`, {
    headers: cookie ? { cookie } : {},
  });

describe("proxy", () => {
  test("a signed-out page visit redirects to sign-in with the path and query kept", () => {
    const res = proxy(request("/reports?a=1"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/sign-in?next=%2Freports%3Fa%3D1",
    );
    expect(res.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
  });

  test("the redirect carries every header next.config sets, with the same values", () => {
    const res = proxy(request("/reports"));
    for (const { key, value } of securityHeaders(false)) expect(res.headers.get(key)).toBe(value);
  });

  test("next never points off-site", () => {
    const res = proxy(request("//evil.com/x"));
    const next = new URL(res.headers.get("location") ?? "").searchParams.get("next");
    expect(next?.startsWith("//")).toBe(false);
  });

  test("a session cookie passes", () => {
    const res = proxy(request("/reports", "better-auth.session_token=abc.def"));
    expect(res.headers.get("location")).toBeNull();
  });

  test("public paths pass without a cookie", () => {
    expect(proxy(request("/api/metrics")).headers.get("location")).toBeNull();
    expect(proxy(request("/sign-in")).headers.get("location")).toBeNull();
  });
});
