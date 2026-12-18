/**
 * @file config.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description When captcha is on, and the verifier forms use: no keys means off, an empty token
 *   is refused without asking the service.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { captchaConfig, captchaVerifier } from "@/lib/captcha/config";

const keys = {
  CAPTCHA_PROVIDER: "turnstile",
  CAPTCHA_MODE: "invisible" as const,
  CAPTCHA_SITE_KEY: "site",
  CAPTCHA_SECRET_KEY: "s3cr3t-value",
  APP_URL: "https://a.test",
};
const off = {
  CAPTCHA_PROVIDER: "turnstile",
  CAPTCHA_MODE: "interactive" as const,
  APP_URL: "https://a.test",
};
const tokenForm = (token: string) => {
  const form = new FormData();
  form.set("captcha", token);
  return form;
};

const answer = (body: unknown, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status }));

/** Runs one check against a set answer; returns the verdict and the reporter. */
const check = async (
  body: unknown,
  { source = keys, action = "sign-in" as const, status = 200 } = {},
) => {
  const report = vi.fn();
  const verify = captchaVerifier(source, answer(body, status), undefined, report);
  const ok = await verify?.(tokenForm("tok-123"), new Headers(), action);
  return { ok, report };
};

describe("captchaConfig", () => {
  test("off without keys", () => {
    expect(captchaConfig(off)).toBeNull();
  });

  test("on with both keys", () => {
    expect(captchaConfig(keys)).toEqual({
      provider: "turnstile",
      siteKey: "site",
      mode: "invisible",
    });
  });

  test("an unknown provider is refused", () => {
    expect(() => captchaConfig({ ...keys, CAPTCHA_PROVIDER: "nope" })).toThrow(
      "Unknown CAPTCHA_PROVIDER: nope",
    );
  });
});

describe("captchaVerifier", () => {
  test("keys that differ from the build's refuse loudly, not every sign-in silently", () => {
    expect(() => captchaVerifier(keys, fetch, "")).toThrow(/rebuild/);
    expect(() => captchaVerifier(keys, fetch, "other-site")).toThrow(/rebuild/);
    expect(captchaVerifier(keys, fetch, "site")).toBeTypeOf("function");
  });

  test("none when off", () => {
    expect(captchaVerifier(off)).toBeUndefined();
  });

  test("an empty token is refused without a request", async () => {
    const fetcher = vi.fn();
    const verify = captchaVerifier(keys, fetcher);
    expect(await verify?.(tokenForm(""), new Headers(), "sign-in")).toBe(false);
    expect(fetcher).not.toHaveBeenCalled();
  });

  test("sends the client IP the edge saw", async () => {
    const fetcher = answer({ success: true, hostname: "a.test", action: "sign-in" });
    const verify = captchaVerifier(keys, fetcher);
    const headers = new Headers({ "x-forwarded-for": "198.51.100.4, 10.0.0.1" });
    expect(await verify?.(tokenForm("tok"), headers, "sign-in")).toBe(true);
    const body = (fetcher.mock.calls[0] as unknown as [string, RequestInit])[1]
      .body as URLSearchParams;
    expect(body.get("remoteip")).toBe("198.51.100.4");
  });
});

describe("captchaVerifier binds a token to this app and this form", () => {
  test("passes for the app's hostname and the form's action", async () => {
    expect((await check({ success: true, hostname: "a.test", action: "sign-in" })).ok).toBe(true);
  });

  test("hostname case, a trailing dot and APP_URL's port do not matter", async () => {
    expect((await check({ success: true, hostname: "A.TEST.", action: "sign-in" })).ok).toBe(true);
    const local = { ...keys, APP_URL: "http://localhost:3000" };
    const answerLocal = { success: true, hostname: "localhost", action: "sign-in" };
    expect((await check(answerLocal, { source: local })).ok).toBe(true);
  });

  test("another site's token, another form's token and a token with no action fail", async () => {
    expect((await check({ success: true, hostname: "b.test", action: "sign-in" })).ok).toBe(false);
    expect((await check({ success: true, hostname: "a.test", action: "register" })).ok).toBe(false);
    expect((await check({ success: true, hostname: "a.test" })).ok).toBe(false);
  });

  test("a refused token fails whatever its hostname", async () => {
    expect((await check({ success: false, hostname: "a.test", action: "sign-in" })).ok).toBe(false);
  });

  test("Cloudflare's test secrets skip the hostname and action checks", async () => {
    const test = { ...keys, CAPTCHA_SECRET_KEY: "1x0000000000000000000000000000000AA" };
    expect((await check({ success: true, hostname: "example.com" }, { source: test })).ok).toBe(
      true,
    );
  });
});

describe("captchaVerifier reports what the operator must fix, and nothing else", () => {
  test("a bad secret and an unreachable service are reported, with the codes", async () => {
    const bad = await check({ success: false, "error-codes": ["invalid-input-secret"] });
    expect(bad.report).toHaveBeenCalledOnce();
    expect(bad.report.mock.calls[0]?.[0]).toBe("error");
    expect(bad.report.mock.calls[0]?.[2]).toMatchObject({ codes: ["invalid-input-secret"] });
    const down = await check({ success: true }, { status: 503 });
    expect(down.report.mock.calls[0]?.[2]).toMatchObject({ codes: ["network"] });
  });

  test("bad and reused tokens are not reported", async () => {
    for (const body of [
      { success: false, "error-codes": ["invalid-input-response"] },
      { success: false, "error-codes": ["timeout-or-duplicate"] },
    ])
      expect((await check(body)).report).not.toHaveBeenCalled();
  });

  test("a malformed request from our side is reported", async () => {
    const { report } = await check({ success: false, "error-codes": ["bad-request"] });
    expect(report.mock.calls[0]?.[2]).toMatchObject({ codes: ["bad-request"] });
  });

  test("a good token from another host or form is reported as a warning, with what it was for", async () => {
    const { ok, report } = await check({
      success: true,
      hostname: "www.a.test",
      action: "sign-in",
    });
    expect(ok).toBe(false);
    expect(report.mock.calls[0]?.[0]).toBe("warn");
    expect(report.mock.calls[0]?.[2]).toMatchObject({
      area: "auth/captcha",
      hostname: "www.a.test",
      action: "sign-in",
      expected: { hostname: "a.test", action: "sign-in" },
    });
  });

  test("the report carries neither the token nor the secret", async () => {
    const { report } = await check({ success: false, "error-codes": ["invalid-input-secret"] });
    const logged = JSON.stringify(report.mock.calls);
    expect(logged).not.toContain("tok-123");
    expect(logged).not.toContain(keys.CAPTCHA_SECRET_KEY);
  });

  test("a reporter that throws still gives a plain refusal", async () => {
    const report = vi.fn(() => {
      throw new Error("sink down");
    });
    const verify = captchaVerifier(keys, answer({ success: true }, 500), undefined, report);
    expect(await verify?.(tokenForm("t"), new Headers(), "sign-in")).toBe(false);
  });
});
