/**
 * @file index.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Picking a mailer from env: Resend with a key and sender, else the log mailer.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { mailerFor } from "@/lib/mail";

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
