/**
 * @file types.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The mail interface every provider fills: one rendered message in, an id out.
 * @whererun [SERVER]
 */

/** A message ready for a provider: HTML and plain text already rendered. */
export type MailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
};

/** What a provider reports for one message. */
export type MailResult = { id: string };

/** A mail provider. Resend ships; Postmark, SES or SMTP is one more file with this shape. */
export type Mailer = {
  /** Provider name, for logs and audit. */
  name: string;
  /**
   * Send one message.
   * @throws Error when the provider refuses it or cannot be reached.
   */
  send: (message: MailMessage) => Promise<MailResult>;
};
