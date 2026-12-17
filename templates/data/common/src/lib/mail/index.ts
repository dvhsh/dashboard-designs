/**
 * @file index.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The app's mailer: Resend when RESEND_API_KEY is set, otherwise the log mailer.
 * @whererun [SERVER]
 */

import { REQUIRE_EMAIL_VERIFICATION, SIGN_IN } from "@/constants/auth";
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
  source: Pick<typeof env, "RESEND_API_KEY" | "MAIL_FROM" | "MAIL_DISABLED"> &
    Partial<Pick<typeof env, "NODE_ENV">>,
): Mailer =>
  source.RESEND_API_KEY && source.MAIL_FROM && !source.MAIL_DISABLED
    ? resendMailer({ apiKey: source.RESEND_API_KEY, from: source.MAIL_FROM })
    : logMailer(logger, { showLinks: source.NODE_ENV !== "production" });

/**
 * Refuse to run in production when the app depends on mail and none is sent: with verification on
 * nobody new could sign in, and with passwords off a lost passkey could never be replaced.
 * @param state The switches, the mailer's name and whether this is production.
 * @throws Error naming the fix.
 */
export const assertMailReady = ({
  requireVerification,
  mailer,
  production,
  password = true,
  magicLink = false,
}: {
  requireVerification: boolean;
  mailer: string;
  production: boolean;
  /** SIGN_IN.password. Off: recovery is an emailed link, so mail must work. */
  password?: boolean;
  /** SIGN_IN.magicLink. On: sign-in itself is an email. */
  magicLink?: boolean;
}): void => {
  if (magicLink && production && mailer !== "resend")
    throw new Error(
      "SIGN_IN.magicLink is on but mail is not sent: set RESEND_API_KEY and MAIL_FROM, or turn magic links off",
    );
  if (!password && production && mailer !== "resend")
    throw new Error(
      "SIGN_IN.password is off but mail is not sent: set RESEND_API_KEY and MAIL_FROM, or a lost passkey locks the account",
    );
  if (requireVerification && production && mailer !== "resend")
    throw new Error(
      "REQUIRE_EMAIL_VERIFICATION is on but mail is not sent: set RESEND_API_KEY and MAIL_FROM, or turn verification off",
    );
};

const store = globalThis as typeof globalThis & { __mailer?: Mailer };

/** The app's mailer, built once per process. */
export const getMailer = (): Mailer => {
  if (!store.__mailer) {
    const mailer = mailerFor(env);
    assertMailReady({
      requireVerification: REQUIRE_EMAIL_VERIFICATION,
      password: SIGN_IN.password,
      magicLink: SIGN_IN.magicLink,
      mailer: mailer.name,
      production: env.NODE_ENV === "production",
    });
    store.__mailer = mailer;
  }
  return store.__mailer;
};
