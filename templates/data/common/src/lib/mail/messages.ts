/**
 * @file messages.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description One builder per template: recipient and link in, a Mail ready for sendMail out.
 * @whererun [SERVER]
 */

import { createElement } from "react";
import { MAGIC_LINK_TTL_MS, RECOVER_TTL_MS } from "@/constants/auth";
import { RESET_TTL_SECONDS, VERIFY_TTL_SECONDS } from "@/constants/mail";
import { ADD_PASSKEY_SUBJECT, AddPasskeyEmail } from "@/emails/add-passkey";
import { INVITE_SUBJECT, InviteEmail } from "@/emails/invite";
import { MAGIC_LINK_SUBJECT, MagicLinkEmail } from "@/emails/magic-link";
import { PASSWORD_CHANGED_SUBJECT, PasswordChangedEmail } from "@/emails/password-changed";
import { RESET_SUBJECT, ResetPasswordEmail } from "@/emails/reset-password";
import { VERIFY_SUBJECT, VerifyEmail } from "@/emails/verify-email";
import type { Mail } from "@/lib/mail/send";

/**
 * The page a reset link opens.
 * @param appUrl The app's base URL.
 * @param token The reset token.
 */
export const resetLink = (appUrl: string, token: string): string =>
  new URL(`/reset-password?token=${encodeURIComponent(token)}`, appUrl).toString();

/**
 * The page an add-a-passkey link opens.
 * @param appUrl The app's base URL.
 * @param token The enrol token.
 */
export const addPasskeyLink = (appUrl: string, token: string): string =>
  new URL(`/add-passkey?token=${encodeURIComponent(token)}`, appUrl).toString();

/**
 * The sign-in link email.
 * @param to Recipient.
 * @param url better-auth's verify link.
 */
export const magicLinkMail = (to: string, url: string): Mail => ({
  template: "magic-link",
  to,
  subject: MAGIC_LINK_SUBJECT,
  react: createElement(MagicLinkEmail, { url, minutes: MAGIC_LINK_TTL_MS / 60_000 }),
});

/**
 * The lost-passkey email.
 * @param to Recipient.
 * @param url The add-a-passkey link.
 */
export const addPasskeyMail = (to: string, url: string): Mail => ({
  template: "add-passkey",
  to,
  subject: ADD_PASSKEY_SUBJECT,
  react: createElement(AddPasskeyEmail, { url, minutes: RECOVER_TTL_MS / 60_000 }),
});

/**
 * The password reset email.
 * @param to Recipient.
 * @param url The reset link.
 */
export const resetPasswordMail = (to: string, url: string): Mail => ({
  template: "reset-password",
  to,
  subject: RESET_SUBJECT,
  react: createElement(ResetPasswordEmail, { url, minutes: RESET_TTL_SECONDS / 60 }),
});

/**
 * The email address check.
 * @param to Recipient.
 * @param url better-auth's verification link.
 */
export const verifyMail = (to: string, url: string): Mail => ({
  template: "verify-email",
  to,
  subject: VERIFY_SUBJECT,
  react: createElement(VerifyEmail, { url, hours: VERIFY_TTL_SECONDS / 3600 }),
});

/**
 * The invite email.
 * @param to The email the invite is for.
 * @param input The link, the inviter's name and when the invite expires (ISO).
 */
export const inviteMail = (
  to: string,
  { url, inviter, expiresAt }: { url: string; inviter: string; expiresAt: string },
): Mail => ({
  template: "invite",
  to,
  subject: INVITE_SUBJECT,
  react: createElement(InviteEmail, {
    url,
    inviter,
    expires: new Date(expiresAt).toLocaleDateString("en", {
      dateStyle: "long",
      timeZone: "UTC",
    }),
  }),
});

/**
 * The notice after a password change or reset.
 * @param to Recipient.
 * @param appUrl The app's base URL, for the forgot-password link.
 */
export const passwordChangedMail = (to: string, appUrl: string): Mail => ({
  template: "password-changed",
  to,
  subject: PASSWORD_CHANGED_SUBJECT,
  react: createElement(PasswordChangedEmail, {
    resetUrl: new URL("/forgot-password", appUrl).toString(),
  }),
});

/**
 * Every template with sample data, for the /dev/emails preview page.
 * @param appUrl The app's base URL.
 */
export const sampleMails = (appUrl: string): Mail[] => [
  resetPasswordMail("ada@example.com", resetLink(appUrl, "sample-token")),
  verifyMail("ada@example.com", new URL("/api/auth/verify-email?token=sample", appUrl).toString()),
  inviteMail("ada@example.com", {
    url: new URL("/invite?token=sample-token", appUrl).toString(),
    inviter: "Grace",
    expiresAt: "2026-12-24T00:00:00.000Z",
  }),
  passwordChangedMail("ada@example.com", appUrl),
  addPasskeyMail("ada@example.com", addPasskeyLink(appUrl, "sample-token")),
  magicLinkMail("ada@example.com", `${appUrl}/api/auth/magic-link/verify?token=sample-token`),
];
