/**
 * @file index.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Picking a mailer from env: Resend with a key and sender, else the log mailer.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { assertMailReady, mailerFor } from "@/lib/mail";

const key = { RESEND_API_KEY: "re_k", MAIL_FROM: "App <a@x.dev>", MAIL_DISABLED: false };

describe("mailerFor", () => {
  test("a key and a sender pick Resend", () => {
    expect(mailerFor(key).name).toBe("resend");
  });

  test("no key, or mail disabled, picks the log mailer", () => {
    expect(mailerFor({ ...key, RESEND_API_KEY: undefined }).name).toBe("log");
    expect(mailerFor({ ...key, MAIL_DISABLED: true }).name).toBe("log");
  });
});

describe("assertMailReady", () => {
  test("refuses verification in production without a real mailer", () => {
    expect(() =>
      assertMailReady({ requireVerification: true, mailer: "log", production: true }),
    ).toThrow(/REQUIRE_EMAIL_VERIFICATION/);
    expect(() =>
      assertMailReady({ requireVerification: true, mailer: "resend", production: true }),
    ).not.toThrow();
    expect(() =>
      assertMailReady({ requireVerification: false, mailer: "log", production: true }),
    ).not.toThrow();
    expect(() =>
      assertMailReady({ requireVerification: true, mailer: "log", production: false }),
    ).not.toThrow();
  });

  test("refuses a passkey-only app in production without a real mailer", () => {
    const base = { requireVerification: false, production: true, password: false };
    expect(() => assertMailReady({ ...base, mailer: "log" })).toThrow(/password/);
    expect(() => assertMailReady({ ...base, mailer: "resend" })).not.toThrow();
    expect(() => assertMailReady({ ...base, mailer: "log", password: true })).not.toThrow();
  });

  test("refuses magic links in production without a real mailer", () => {
    const base = { requireVerification: false, production: true, magicLink: true };
    expect(() => assertMailReady({ ...base, mailer: "log" })).toThrow(/magicLink/);
    expect(() => assertMailReady({ ...base, mailer: "resend" })).not.toThrow();
    expect(() => assertMailReady({ ...base, mailer: "log", production: false })).not.toThrow();
  });
});
