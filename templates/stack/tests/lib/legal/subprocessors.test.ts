/**
 * @file subprocessors.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The sub-processor list names only what this deployment uses.
 * @whererun [SERVER]
 */

import { expect, test } from "vitest";
import { subprocessors } from "@/lib/legal/subprocessors";

test("only configured services are listed", () => {
  expect(subprocessors({}, "coolify").map((s) => s.name)).toEqual([]);
  expect(
    subprocessors(
      { RESEND_API_KEY: "re_x", CAPTCHA_SITE_KEY: "k", CAPTCHA_SECRET_KEY: "s" },
      "cloudflare",
    ).map((s) => s.name),
  ).toEqual(["Cloudflare", "Resend", "Cloudflare Turnstile"]);
});
