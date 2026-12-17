/**
 * @file security-headers.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The CSP and security headers every response carries.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { contentSecurityPolicy, securityHeaders } from "@/constants/security-headers";

describe("contentSecurityPolicy", () => {
  test("production locks framing, plugins and base, without eval", () => {
    const csp = contentSecurityPolicy(false);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'none'");
    expect(csp).not.toContain("unsafe-eval");
  });

  test("development allows eval for React's debug tooling", () => {
    expect(contentSecurityPolicy(true)).toContain("'unsafe-eval'");
  });
});

describe("securityHeaders", () => {
  test("lists the CSP, HSTS, nosniff and COOP", () => {
    const headers = Object.fromEntries(securityHeaders(false).map((h) => [h.key, h.value]));
    expect(headers["Content-Security-Policy"]).toBe(contentSecurityPolicy(false));
    expect(headers["Strict-Transport-Security"]).toContain("max-age=");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["Cross-Origin-Opener-Policy"]).toBe("same-origin");
  });
});
