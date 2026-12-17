/**
 * @file index.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The app's mailer: Resend when RESEND_API_KEY is set, otherwise the log mailer.
 * @whererun [SERVER]
 */

import { env } from "@/lib/env";
import { logMailer } from "@/lib/mail/log";
import { resendMailer } from "@/lib/mail/resend";
import type { Mailer } from "@/lib/mail/types";
import { logger } from "@/lib/observability/logger";

/**
 * Pick a mailer from env. Env validation already refuses a production server with no key
 * unless MAIL_DISABLED is true.
 * @param source The validated env.
 */
export const mailerFor = (
  source: Pick<typeof env, "RESEND_API_KEY" | "MAIL_FROM" | "MAIL_DISABLED">,
): Mailer =>
  source.RESEND_API_KEY && source.MAIL_FROM && !source.MAIL_DISABLED
    ? resendMailer({ apiKey: source.RESEND_API_KEY, from: source.MAIL_FROM })
    : logMailer(logger);

const store = globalThis as typeof globalThis & { __mailer?: Mailer };

/** The app's mailer, built once per process. */
export const getMailer = (): Mailer => {
  store.__mailer ??= mailerFor(env);
  return store.__mailer;
};
