/**
 * @file log.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The log mailer records the domain and subject only, never the address or body.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { logMailer } from "@/lib/mail/log";

describe("logMailer", () => {
  test("logs the domain and subject, not the address or the body", async () => {
    const info = vi.fn();
    await logMailer({ info }).send({
      to: "ada@example.com",
      subject: "Reset your password",
      html: "<a href='/reset-password?token=secret'>x</a>",
      text: "token=secret",
    });
    const logged = JSON.stringify(info.mock.calls);
    expect(logged).toContain("example.com");
    expect(logged).toContain("Reset your password");
    expect(logged).not.toContain("ada@");
    expect(logged).not.toContain("secret");
  });
});

describe("logMailer in dev", () => {
  test("with showLinks, logs the first link so a reset can be finished without a key", async () => {
    const info = vi.fn();
    await logMailer({ info }, { showLinks: true }).send({
      to: "ada@example.com",
      subject: "Reset your password",
      html: "",
      text: "Open http://localhost:3000/reset-password?token=abc to continue",
    });
    expect(JSON.stringify(info.mock.calls)).toContain(
      "http://localhost:3000/reset-password?token=abc",
    );
    expect(JSON.stringify(info.mock.calls)).not.toContain("ada@");
  });
});
