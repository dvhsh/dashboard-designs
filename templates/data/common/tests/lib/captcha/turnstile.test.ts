/**
 * @file turnstile.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Turnstile's server check: the request it sends, and that what each failure reports.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { TURNSTILE_VERIFY_URL, turnstile, turnstileLanguage } from "@/lib/captcha/turnstile";

const answer = (body: unknown, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status }));

describe("turnstile.verify", () => {
  test("posts secret, token and IP to siteverify", async () => {
    const fetcher = answer({ success: true });
    expect((await turnstile.verify("sec", "tok", "203.0.113.9", fetcher)).success).toBe(true);
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(TURNSTILE_VERIFY_URL);
    const body = init.body as URLSearchParams;
    expect(body.get("secret")).toBe("sec");
    expect(body.get("response")).toBe("tok");
    expect(body.get("remoteip")).toBe("203.0.113.9");
  });

  test("an error status and a failed or timed-out request are network failures", async () => {
    const network = { success: false, codes: ["network"] };
    expect(await turnstile.verify("s", "t", undefined, answer({ success: true }, 500))).toEqual(
      network,
    );
    for (const name of ["Error", "AbortError", "TimeoutError"]) {
      const broken = vi.fn(async () => {
        throw new DOMException("gone", name);
      });
      expect(await turnstile.verify("s", "t", undefined, broken)).toEqual(network);
    }
  });

  test("stops waiting: the request carries an abort signal", async () => {
    const fetcher = answer({ success: true });
    await turnstile.verify("s", "t", undefined, fetcher);
    const [, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  test("passes on Cloudflare's error codes, hostname and action", async () => {
    const fetcher = answer({
      success: false,
      "error-codes": ["invalid-input-secret"],
      hostname: "a.test",
      action: "sign-in",
    });
    expect(await turnstile.verify("s", "t", undefined, fetcher)).toEqual({
      success: false,
      codes: ["invalid-input-secret"],
      hostname: "a.test",
      action: "sign-in",
    });
  });
});

describe("turnstile.verify with an odd answer", () => {
  test("error codes that are not a list come back as none", async () => {
    const fetcher = answer({ success: false, "error-codes": "invalid-input-secret" });
    expect((await turnstile.verify("s", "t", undefined, fetcher)).codes).toEqual([]);
  });
});

describe("turnstile.render", () => {
  test("names the form's action", () => {
    const render = vi.fn((_el: HTMLElement, _options: Record<string, unknown>) => "id");
    vi.stubGlobal("turnstile", { render, reset: vi.fn() });
    turnstile.render({} as HTMLElement, {
      siteKey: "k",
      mode: "interactive",
      locale: "en",
      action: "register",
      onToken: () => {},
    });
    expect(render.mock.calls[0]?.[1]).toMatchObject({ action: "register" });
    vi.unstubAllGlobals();
  });
});

describe("turnstileLanguage", () => {
  test("English pages ask for English; every other locale lets Turnstile follow the browser", () => {
    expect(turnstileLanguage("en")).toBe("en");
    expect(turnstileLanguage("en-XA")).toBe("en");
    expect(turnstileLanguage("pt-BR")).toBe("auto");
    expect(turnstileLanguage("de")).toBe("auto");
  });
});
