/**
 * @file send.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Render a React Email template and send it, with a timeout and an audit entry.
 * Never throws: a failed send is logged and recorded, and the caller decides what to show.
 * @whererun [SERVER]
 */

import { render } from "@react-email/components";
import type { ReactElement } from "react";
import { MAIL_TIMEOUT_MS } from "@/constants/mail";
import { recordAudit } from "@/lib/db/collections/audit-log";
import type { Db } from "@/lib/db/types";
import type { Mailer, MailMessage } from "@/lib/mail/types";
import { logger } from "@/lib/observability/logger";

/** The templates that ship. Add a name here with each new template. */
export type MailTemplate =
  | "reset-password"
  | "verify-email"
  | "invite"
  | "password-changed"
  | "add-passkey"
  | "magic-link"
  | "notification"
  | "change-email"
  | "workspace-invite";

/** One email to send. */
export type Mail = { template: MailTemplate; to: string; subject: string; react: ReactElement };

/** Where to send and record. */
export type MailDeps = { mailer: Mailer; db?: Db; timeoutMs?: number };

/**
 * HTML and plain text from one React tree.
 * @param react The template element.
 */
export const renderMail = async (
  react: ReactElement,
): Promise<Pick<MailMessage, "html" | "text">> => ({
  html: await render(react),
  text: await render(react, { plainText: true }),
});

const withTimeout = <T>(work: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`mail timed out after ${ms} ms`)), ms);
    work.then(resolve, reject).finally(() => clearTimeout(timer));
  });

/**
 * Render and send one email. Records `mail.send` or `mail.fail` with the template and the
 * recipient's domain only: never the address, the body or a token.
 * @param mail Template name, recipient, subject and element.
 * @param deps Mailer, database (for audit) and timeout.
 * @returns True when the provider took the message.
 */
export const sendMail = async (
  { template, to, subject, react }: Mail,
  { mailer, db, timeoutMs = MAIL_TIMEOUT_MS }: MailDeps,
): Promise<boolean> => {
  const domain = to.split("@")[1] ?? "";
  let ok = true;
  try {
    await withTimeout(
      renderMail(react).then((body) => mailer.send({ to, subject, ...body })),
      timeoutMs,
    );
  } catch (error) {
    ok = false;
    logger.warn(
      { mail: { template, domain, provider: mailer.name }, err: (error as Error).message },
      "mail failed",
    );
  }
  if (db)
    await recordAudit(db, {
      actorKind: "system",
      actorId: "mail",
      action: ok ? "mail.send" : "mail.fail",
      targetType: "mail",
      targetId: template,
      metadata: { domain, provider: mailer.name },
    }).catch(() => undefined); // Mail is done either way; a lost audit row is not an error page.
  return ok;
};
