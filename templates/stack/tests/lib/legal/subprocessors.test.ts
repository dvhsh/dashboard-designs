/**
 * @file subprocessors.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The sub-processor list names only what this deployment uses.
 * @whererun [SERVER]
 */

import { expect, test } from "vitest";
import { subprocessors } from "@/lib/legal/subprocessors";

test("the host is always named, so the page never claims there is none", () => {
  expect(subprocessors({}, "coolify").map((s) => s.purpose)).toEqual(["hosting"]);
  expect(
    subprocessors(
      { LEGAL_HOSTING: "Hetzner|https://www.hetzner.com/legal/privacy-policy" },
      "coolify",
    )[0],
  ).toMatchObject({
    name: "Hetzner",
    link: "https://www.hetzner.com/legal/privacy-policy",
  });
});

test("a database or cache on another host is listed by its host name", () => {
  const rows = subprocessors(
    { DATABASE_URL: "postgres://u:p@db.neon.tech/x", REDIS_URL: "redis://localhost:6379" },
    "coolify",
  );
  expect(rows.map((r) => r.name)).toEqual(expect.arrayContaining(["db.neon.tech"]));
  expect(rows.map((r) => r.name)).not.toContain("localhost");
});

test("only configured services are listed", () => {
  expect(
    subprocessors(
      { RESEND_API_KEY: "re_x", CAPTCHA_SITE_KEY: "k", CAPTCHA_SECRET_KEY: "s" },
      "cloudflare",
    ).map((s) => s.name),
  ).toEqual(["Cloudflare", "Resend", "Cloudflare Turnstile"]);
  expect(subprocessors({ RESEND_API_KEY: "re_x" }, "coolify").map((s) => s.name)).toContain(
    "Resend",
  );
});
