/**
 * @file turnstile.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Turnstile's server check: the request it sends, and that every failure answers false.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { TURNSTILE_VERIFY_URL, turnstile, turnstileLanguage } from "@/lib/captcha/turnstile";

const answer = (body: unknown, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status }));

describe("turnstile.verify", () => {
  test("posts secret, token and IP to siteverify", async () => {
    const fetcher = answer({ success: true });
    expect(await turnstile.verify("sec", "tok", "203.0.113.9", fetcher)).toBe(true);
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(TURNSTILE_VERIFY_URL);
    const body = init.body as URLSearchParams;
    expect(body.get("secret")).toBe("sec");
    expect(body.get("response")).toBe("tok");
    expect(body.get("remoteip")).toBe("203.0.113.9");
  });

  test("a refused token, an error status and a failed request all answer false", async () => {
    expect(await turnstile.verify("s", "t", undefined, answer({ success: false }))).toBe(false);
    expect(await turnstile.verify("s", "t", undefined, answer({ success: true }, 500))).toBe(false);
    const broken = vi.fn(async () => {
      throw new Error("offline");
    });
    expect(await turnstile.verify("s", "t", undefined, broken)).toBe(false);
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
