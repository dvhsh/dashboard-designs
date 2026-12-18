/**
 * @file proxy.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The cookie-only gate: signed-out page visits go to sign-in, everything else passes.
 * @whererun [SERVER]
 */

import { NextRequest } from "next/server";
import { afterEach, describe, expect, test, vi } from "vitest";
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

/**
 * Load the proxy fresh, with routing built from these env values.
 * @param env NODE_ENV and I18N_LOCALES for this load.
 */
const load = async (env: { NODE_ENV: string; I18N_LOCALES: string }) => {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", env.NODE_ENV);
  vi.stubEnv("I18N_LOCALES", env.I18N_LOCALES);
  return (await import("@/proxy")).proxy;
};

const SESSION = "better-auth.session_token=abc.def";

describe("proxy with locales", () => {
  afterEach(() => vi.unstubAllEnvs());

  test("a signed-out visit to a German page goes to German sign-in, next kept without the prefix", async () => {
    const run = await load({ NODE_ENV: "production", I18N_LOCALES: "en,de" });
    const res = run(request("/de/records"));
    expect(res.headers.get("location")).toBe("http://localhost:3000/de/sign-in?next=%2Frecords");
  });

  test("German sign-in itself is public", async () => {
    const run = await load({ NODE_ENV: "production", I18N_LOCALES: "en,de" });
    expect(run(request("/de/sign-in")).headers.get("location")).toBeNull();
  });

  test("an /en prefix redirects to the unprefixed path", async () => {
    const run = await load({ NODE_ENV: "production", I18N_LOCALES: "en,de" });
    const res = run(request("/en/overview", SESSION));
    expect(new URL(res.headers.get("location") ?? "").pathname).toBe("/overview");
  });

  test("next never points off-site through a locale prefix", async () => {
    const run = await load({ NODE_ENV: "production", I18N_LOCALES: "en,de" });
    for (const path of ["/de//evil.com", "/de/%2F%2Fevil.com"]) {
      const location = run(request(path)).headers.get("location") ?? "";
      expect(new URL(location).origin).toBe("http://localhost:3000");
      expect(new URL(location).searchParams.get("next")?.startsWith("//")).not.toBe(true);
    }
  });

  test("redirects carry the security headers", async () => {
    const run = await load({ NODE_ENV: "production", I18N_LOCALES: "en,de" });
    const res = run(request("/en/overview", SESSION));
    for (const { key, value } of securityHeaders(false)) expect(res.headers.get(key)).toBe(value);
  });

  test("en-XA is not a locale in production", async () => {
    const run = await load({ NODE_ENV: "production", I18N_LOCALES: "en,en-XA" });
    const res = run(request("/en-XA/overview", SESSION));
    expect(res.headers.get("location")).toBeNull();
    expect(res.headers.get("x-middleware-rewrite")).toContain("/en/en-XA/overview");
  });

  test("en-XA is served in development", async () => {
    const run = await load({ NODE_ENV: "development", I18N_LOCALES: "en" });
    const res = run(request("/en-XA/overview", SESSION));
    expect(res.headers.get("x-middleware-rewrite") ?? "").not.toContain("/en/en-XA");
  });

  test("the locale cookie sends an unprefixed visit to that locale", async () => {
    const run = await load({ NODE_ENV: "production", I18N_LOCALES: "en,de" });
    const res = run(request("/overview", `${SESSION}; NEXT_LOCALE=de`));
    expect(new URL(res.headers.get("location") ?? "").pathname).toBe("/de/overview");
  });
});
