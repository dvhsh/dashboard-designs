/**
 * @file sent-note.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The invite panel says "Sent to" only when a real mailer took the email; with mail off (the log mailer) it says nothing went out.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { sentNote } from "@/lib/mail/sent-note";

describe("sentNote", () => {
  test("no note when no email was asked for", () => {
    expect(sentNote({ to: null, send: true, ok: true, mailer: "resend" })).toBeNull();
    expect(sentNote({ to: "a@x.dev", send: false, ok: false, mailer: "resend" })).toBeNull();
  });

  test("sent, or may have failed, through a real mailer", () => {
    expect(sentNote({ to: "a@x.dev", send: true, ok: true, mailer: "resend" })).toEqual({
      key: "account.notices.sentTo",
      to: "a@x.dev",
    });
    expect(sentNote({ to: "a@x.dev", send: true, ok: false, mailer: "resend" })?.key).toBe(
      "account.notices.mailFailed",
    );
  });

  test("mail off: never claims it was sent", () => {
    expect(sentNote({ to: "a@x.dev", send: true, ok: true, mailer: "log" })).toEqual({
      key: "account.notices.mailOff",
      to: "a@x.dev",
    });
  });
});
