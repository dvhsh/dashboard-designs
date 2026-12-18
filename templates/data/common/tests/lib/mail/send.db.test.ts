/**
 * @file send.db.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description sendMail: renders HTML and text, never throws, times out, audits without the address.
 * @whererun [SERVER]
 */

import { createElement } from "react";
import { describe, expect, test } from "vitest";
import { ResetPasswordEmail } from "@/emails/reset-password";
import { listAudit } from "@/lib/db/collections/audit-log";
import { memoryMailer } from "@/lib/mail/memory";
import { sendMail } from "@/lib/mail/send";
import { ENGLISH_MAIL } from "@/lib/mail/text";
import type { Mailer } from "@/lib/mail/types";
import { openTestDb } from "../../_helpers/test-db";

const url = "http://localhost:3000/reset-password?token=abc";
const mail = {
  template: "reset-password" as const,
  to: "ada@example.com",
  subject: "Reset your password",
  react: createElement(ResetPasswordEmail, { url, minutes: 60, t: ENGLISH_MAIL.t, lang: "en" }),
};

describe("sendMail", () => {
  test("sends HTML and plain text from one template", async () => {
    const mailer = memoryMailer();
    expect(await sendMail(mail, { mailer })).toBe(true);
    const [sent] = mailer.sent;
    expect(sent?.to).toBe("ada@example.com");
    expect(sent?.html).toContain("<html");
    expect(sent?.html).toContain(url);
    expect(sent?.text).toContain(url);
    expect(sent?.text).not.toContain("<");
  });

  test("a provider error returns false instead of throwing", async () => {
    expect(await sendMail(mail, { mailer: memoryMailer(new Error("down")) })).toBe(false);
  });

  test("a provider that hangs times out", async () => {
    const hang: Mailer = { name: "hang", send: () => new Promise(() => undefined) };
    expect(await sendMail(mail, { mailer: hang, timeoutMs: 20 })).toBe(false);
  });

  test("audits the template and domain, never the address or the link", async () => {
    const db = await openTestDb();
    await sendMail(mail, { mailer: memoryMailer(), db });
    await sendMail(mail, { mailer: memoryMailer(new Error("down")), db });
    const { items } = await listAudit(db, {});
    expect(items.map((e) => e.action).sort()).toEqual(["mail.fail", "mail.send"]);
    const text = JSON.stringify(items);
    expect(text).toContain("example.com");
    expect(text).not.toContain("ada@");
    expect(text).not.toContain("token=abc");
  });
});
