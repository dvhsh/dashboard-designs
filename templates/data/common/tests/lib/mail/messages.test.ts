/**
 * @file messages.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Each template builder: the link reaches the text, and the reset link is the app's page.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  addPasskeyLink,
  inviteMail,
  passwordChangedMail,
  resetLink,
  sampleMails,
} from "@/lib/mail/messages";
import { renderMail } from "@/lib/mail/send";
import { ENGLISH_MAIL, mailLang } from "@/lib/mail/text";

const app = "http://localhost:3000";

describe("mail messages", () => {
  test("the reset link opens the app's reset page and escapes the token", () => {
    expect(resetLink(app, "a b/c")).toBe(`${app}/reset-password?token=a%20b%2Fc`);
    expect(addPasskeyLink(app, "a b")).toBe(`${app}/add-passkey?token=a%20b`);
  });

  test("every template renders, with its link in the plain text", async () => {
    const mails = sampleMails(app);
    expect(mails.map((m) => m.template).sort()).toEqual([
      "add-passkey",
      "change-email",
      "invite",
      "magic-link",
      "notification",
      "password-changed",
      "reset-password",
      "verify-email",
      "workspace-invite",
    ]);
    for (const mail of mails) {
      const { text } = await renderMail(mail.react);
      expect(text, mail.template).toMatch(/http:\/\/localhost:3000\/\S+/);
    }
  });

  test("the invite names the inviter and a readable expiry", async () => {
    const mail = inviteMail(
      "a@x.dev",
      {
        url: `${app}/invite?token=t`,
        inviter: "Grace",
        expiresAt: "2026-12-24T12:00:00.000Z",
      },
      ENGLISH_MAIL,
    );
    const { text } = await renderMail(mail.react);
    expect(text).toContain("Grace");
    expect(text).toContain("December 24, 2026");
  });

  test("a mail in another locale links to that locale's page and says which language it is", async () => {
    expect(resetLink(app, "t", "de")).toBe(`${app}/de/reset-password?token=t`);
    expect(resetLink(app, "t")).toBe(`${app}/reset-password?token=t`);
    const mail = passwordChangedMail("a@x.dev", app, await mailLang("de"));
    const { html } = await renderMail(mail.react);
    expect(html).toContain('lang="de"');
    expect(html).toContain(`${app}/de/forgot-password`);
  });
});
