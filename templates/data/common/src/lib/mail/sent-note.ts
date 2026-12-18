/**
 * @file sent-note.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description What a panel says after it was asked to email a link: sent, may have failed, or mail is off (the log mailer sends nothing, so "Sent to" would be false).
 * @whererun [SERVER]
 */

/** A message key and the address it names. */
export type SentNote = {
  key: "account.notices.sentTo" | "account.notices.mailFailed" | "account.notices.mailOff";
  to: string;
};

/**
 * The note to show, or null when no email was asked for.
 * @param input.to The address, if any.
 * @param input.send Whether the person asked for the email.
 * @param input.ok Whether the mailer took it.
 * @param input.mailer The mailer's name; "log" means mail is off.
 */
export const sentNote = ({
  to,
  send,
  ok,
  mailer,
}: {
  to: string | null;
  send: boolean;
  ok: boolean;
  mailer: string;
}): SentNote | null => {
  if (!send || !to) return null;
  if (mailer === "log") return { key: "account.notices.mailOff", to };
  // A timeout does not stop the provider, so a "failed" email may still arrive.
  return { key: ok ? "account.notices.sentTo" : "account.notices.mailFailed", to };
};
