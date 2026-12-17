/**
 * @file resend.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The Resend provider. The only file that imports the resend SDK (mail-imports).
 * @whererun [SERVER]
 */

import { Resend } from "resend";
import type { Mailer } from "@/lib/mail/types";

/** The part of the SDK client this provider uses, so tests can pass a fake. */
export type ResendClient = Pick<Resend, "emails">;

/**
 * A mailer that sends through Resend.
 * @param options API key and sender (`App <noreply@your-domain>`, on a domain verified at Resend).
 * @param client An SDK client; built from the key by default.
 */
export const resendMailer = (
  { apiKey, from }: { apiKey: string; from: string },
  client: ResendClient = new Resend(apiKey),
): Mailer => ({
  name: "resend",
  send: async ({ to, subject, html, text, replyTo }) => {
    const { data, error } = await client.emails.send({ from, to, subject, html, text, replyTo });
    if (error || !data) throw new Error(`Resend refused the message: ${error?.name ?? "no id"}`);
    return { id: data.id };
  },
});
