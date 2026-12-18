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
  CAPTCHA_SECRET_KEY: "secret",
};
const off = { CAPTCHA_PROVIDER: "turnstile", CAPTCHA_MODE: "interactive" as const };
const tokenForm = (token: string) => {
  const form = new FormData();
  form.set("captcha", token);
  return form;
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
    expect(await verify?.(tokenForm(""), new Headers())).toBe(false);
    expect(fetcher).not.toHaveBeenCalled();
  });

  test("sends the client IP the edge saw", async () => {
    const fetcher = vi.fn(async () => Response.json({ success: true }));
    const verify = captchaVerifier(keys, fetcher);
    const headers = new Headers({ "x-forwarded-for": "198.51.100.4, 10.0.0.1" });
    expect(await verify?.(tokenForm("tok"), headers)).toBe(true);
    const body = (fetcher.mock.calls[0] as unknown as [string, RequestInit])[1]
      .body as URLSearchParams;
    expect(body.get("remoteip")).toBe("198.51.100.4");
  });
});
