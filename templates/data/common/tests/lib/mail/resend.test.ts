/**
 * @file resend.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The Resend provider: what it hands the SDK, and a refusal becoming an error.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { type ResendClient, resendMailer } from "@/lib/mail/resend";

const message = { to: "a@x.dev", subject: "Hi", html: "<p>Hi</p>", text: "Hi" };
const from = "App <noreply@x.dev>";

const fake = (result: unknown) => {
  const send = vi.fn(async () => result);
  return { client: { emails: { send } } as unknown as ResendClient, send };
};

describe("resendMailer", () => {
  test("sends from MAIL_FROM with HTML and text, and returns Resend's id", async () => {
    const { client, send } = fake({ data: { id: "re_1" }, error: null });
    expect(await resendMailer({ apiKey: "re_k", from }, client).send(message)).toEqual({
      id: "re_1",
    });
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ ...message, from }));
  });

  test("a refusal throws without the key in the message", async () => {
    const { client } = fake({ data: null, error: { name: "validation_error", message: "bad" } });
    await expect(resendMailer({ apiKey: "re_secret", from }, client).send(message)).rejects.toThrow(
      /validation_error/,
    );
    await expect(
      resendMailer({ apiKey: "re_secret", from }, client).send(message),
    ).rejects.not.toThrow(/re_secret/);
  });
});
