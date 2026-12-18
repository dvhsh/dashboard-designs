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

  test("no extra sources: no frame-src, and script and connect stay self", () => {
    const csp = contentSecurityPolicy(false, { script: [], frame: [], connect: [] });
    expect(csp).toBe(contentSecurityPolicy(false));
    expect(csp).not.toContain("frame-src");
    expect(csp).toContain("connect-src 'self';");
  });

  test("extra sources join script-src, connect-src and a frame-src", () => {
    const o = "https://captcha.test";
    const csp = contentSecurityPolicy(false, { script: [o], frame: [o], connect: [o] });
    expect(csp).toContain(`script-src 'self' 'unsafe-inline' ${o}`);
    expect(csp).toContain(`connect-src 'self' ${o}`);
    expect(csp).toContain(`frame-src ${o}`);
  });

  test("development allows eval for React's debug tooling", () => {
    expect(contentSecurityPolicy(true)).toContain("'unsafe-eval'");
  });
});

describe("securityHeaders", () => {
  test("lists the CSP, HSTS, nosniff, COOP and CORP", () => {
    const headers = Object.fromEntries(securityHeaders(false).map((h) => [h.key, h.value]));
    expect(headers["Content-Security-Policy"]).toBe(contentSecurityPolicy(false));
    expect(headers["Strict-Transport-Security"]).toContain("max-age=");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["Cross-Origin-Opener-Policy"]).toBe("same-origin");
    // Other sites cannot embed the app's responses (avatars, uploads, JSON) cross-origin.
    expect(headers["Cross-Origin-Resource-Policy"]).toBe("same-origin");
  });
});
