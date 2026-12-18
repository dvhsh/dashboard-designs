/**
 * @file text.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Mail text in the recipient's locale, with English under anything not translated.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { ENGLISH_MAIL, mailLang } from "@/lib/mail/text";

describe("mailLang", () => {
  test("English is ready without loading", async () => {
    expect(await mailLang("en")).toBe(ENGLISH_MAIL);
    expect(ENGLISH_MAIL.t("invite.heading")).toBe("You're invited");
  });

  test("a locale with no translation keeps its own code and falls back to English", async () => {
    const lang = await mailLang("de");
    expect(lang.locale).toBe("de");
    expect(lang.t("verify.note", { hours: 24 })).toBe("The link works for 24 hours.");
  });
});
