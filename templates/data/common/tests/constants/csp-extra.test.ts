/**
 * @file csp-extra.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The CSP sources captcha adds: none without keys, the provider's with them.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { captchaCsp } from "@/constants/csp-extra";

const ORIGIN = "https://challenges.cloudflare.com";

describe("captchaCsp", () => {
  test("nothing without both keys", () => {
    expect(captchaCsp({})).toEqual({ script: [], frame: [], connect: [] });
    expect(captchaCsp({ CAPTCHA_SITE_KEY: "site" })).toEqual({
      script: [],
      frame: [],
      connect: [],
    });
  });

  test("Turnstile's origin in all three with keys", () => {
    const keys = { CAPTCHA_SITE_KEY: "site", CAPTCHA_SECRET_KEY: "secret" };
    expect(captchaCsp(keys)).toEqual({ script: [ORIGIN], frame: [ORIGIN], connect: [ORIGIN] });
  });
});
