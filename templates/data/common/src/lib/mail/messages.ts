/**
 * @file messages.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description One builder per template: recipient and link in, a Mail ready for sendMail out.
 *   i18n-namespace: email
 * @whererun [SERVER]
 */

import { createElement } from "react";
import { MAGIC_LINK_TTL_MS, RECOVER_TTL_MS } from "@/constants/auth";
import { RESET_TTL_SECONDS, VERIFY_TTL_SECONDS } from "@/constants/mail";
import { PWA_APP } from "@/constants/pwa";
import { AddPasskeyEmail } from "@/emails/add-passkey";
import { ChangeEmailEmail } from "@/emails/change-email";
import { InviteEmail } from "@/emails/invite";
import { MagicLinkEmail } from "@/emails/magic-link";
import { NotificationEmail } from "@/emails/notification";
import { PasswordChangedEmail } from "@/emails/password-changed";
import { ResetPasswordEmail } from "@/emails/reset-password";
import { VerifyEmail } from "@/emails/verify-email";
import { WorkspaceInviteEmail } from "@/emails/workspace-invite";
import { localePath } from "@/i18n/routing";
import type { Mail } from "@/lib/mail/send";
import { ENGLISH_MAIL, type MailLang } from "@/lib/mail/text";

/**
 * The page a reset link opens.
 * @param appUrl The app's base URL.
 * @param token The reset token.
 * @param locale The recipient's locale; the page opens in it.
 */
export const resetLink = (appUrl: string, token: string, locale = "en"): string =>
  new URL(
    localePath(locale, `/reset-password?token=${encodeURIComponent(token)}`),
    appUrl,
  ).toString();

/**
 * The page an add-a-passkey link opens.
 * @param appUrl The app's base URL.
 * @param token The enrol token.
 * @param locale The recipient's locale; the page opens in it.
 */
export const addPasskeyLink = (appUrl: string, token: string, locale = "en"): string =>
  new URL(localePath(locale, `/add-passkey?token=${encodeURIComponent(token)}`), appUrl).toString();

/**
 * The sign-in link email.
 * @param to Recipient.
 * @param url better-auth's verify link.
 * @param lang The recipient's mail text and locale.
 */
export const magicLinkMail = (to: string, url: string, { t, locale }: MailLang): Mail => ({
  template: "magic-link",
  to,
  subject: t("magicLink.subject"),
  react: createElement(MagicLinkEmail, {
    url,
    minutes: MAGIC_LINK_TTL_MS / 60_000,
    t,
    lang: locale,
  }),
});

/**
 * The lost-passkey email.
 * @param to Recipient.
 * @param url The add-a-passkey link.
 * @param lang The recipient's mail text and locale.
 */
export const addPasskeyMail = (to: string, url: string, { t, locale }: MailLang): Mail => ({
  template: "add-passkey",
  to,
  subject: t("addPasskey.subject"),
  react: createElement(AddPasskeyEmail, { url, minutes: RECOVER_TTL_MS / 60_000, t, lang: locale }),
});

/**
 * The password reset email.
 * @param to Recipient.
 * @param url The reset link.
 * @param lang The recipient's mail text and locale.
 */
export const resetPasswordMail = (to: string, url: string, { t, locale }: MailLang): Mail => ({
  template: "reset-password",
  to,
  subject: t("resetPassword.subject"),
  react: createElement(ResetPasswordEmail, {
    url,
    minutes: RESET_TTL_SECONDS / 60,
    t,
    lang: locale,
  }),
});

/**
 * The email address check.
 * @param to Recipient.
 * @param url better-auth's verification link.
 * @param lang The recipient's mail text and locale.
 */
export const verifyMail = (to: string, url: string, { t, locale }: MailLang): Mail => ({
  template: "verify-email",
  to,
  subject: t("verify.subject"),
  react: createElement(VerifyEmail, { url, hours: VERIFY_TTL_SECONDS / 3600, t, lang: locale }),
});

/**
 * The invite email.
 * @param to The email the invite is for.
 * @param input The link, the inviter's name and when the invite expires (ISO).
 * @param lang The recipient's mail text and locale.
 */
export const inviteMail = (
  to: string,
  { url, inviter, expiresAt }: { url: string; inviter: string; expiresAt: string },
  { t, locale }: MailLang,
): Mail => ({
  template: "invite",
  to,
  subject: t("invite.subject", { app: PWA_APP.name }),
  react: createElement(InviteEmail, {
    url,
    inviter,
    expires: new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(
      new Date(expiresAt),
    ),
    t,
    lang: locale,
  }),
});

/**
 * The notice after a password change or reset.
 * @param to Recipient.
 * @param appUrl The app's base URL, for the forgot-password link.
 * @param lang The recipient's mail text and locale.
 */
export const passwordChangedMail = (to: string, appUrl: string, { t, locale }: MailLang): Mail => ({
  template: "password-changed",
  to,
  subject: t("passwordChanged.subject"),
  react: createElement(PasswordChangedEmail, {
    resetUrl: new URL(localePath(locale, "/forgot-password"), appUrl).toString(),
    t,
    lang: locale,
  }),
});

/**
 * The confirmation an email change waits for, sent to the current address.
 * @param to The current address.
 * @param change The confirm link and the requested address.
 * @param lang The recipient's mail text and locale.
 */
export const changeEmailMail = (
  to: string,
  { url, newEmail }: { url: string; newEmail: string },
  { t, locale }: MailLang,
): Mail => ({
  template: "change-email",
  to,
  subject: t("changeEmail.subject"),
  react: createElement(ChangeEmailEmail, { url, newEmail, t, lang: locale }),
});

/**
 * An invitation to a workspace.
 * @param to The invited address.
 * @param invite The accept link, the workspace's name and who invited.
 * @param lang The recipient's mail text and locale.
 */
export const workspaceInviteMail = (
  to: string,
  { url, workspace, inviter }: { url: string; workspace: string; inviter: string },
  { t, locale }: MailLang,
): Mail => ({
  template: "workspace-invite",
  to,
  subject: t("workspaceInvite.subject", { workspace, inviter }),
  react: createElement(WorkspaceInviteEmail, { url, workspace, inviter, t, lang: locale }),
});

/**
 * A notification by mail.
 * @param to Recipient.
 * @param notification Its text (already translated) and where it leads (an absolute URL).
 * @param lang The recipient's mail text and locale.
 */
export const notificationMail = (
  to: string,
  { text, url }: { text: string; url: string },
  { t, locale }: MailLang,
): Mail => ({
  template: "notification",
  to,
  subject: t("notification.subject", { text }),
  react: createElement(NotificationEmail, { text, url, t, lang: locale }),
});

/**
 * Every template with sample data, for the /dev/emails preview page.
 * @param appUrl The app's base URL.
 * @param lang The language to preview in; English by default.
 */
export const sampleMails = (appUrl: string, lang: MailLang = ENGLISH_MAIL): Mail[] => [
  resetPasswordMail("ada@example.com", resetLink(appUrl, "sample-token"), lang),
  verifyMail(
    "ada@example.com",
    new URL("/api/auth/verify-email?token=sample", appUrl).toString(),
    lang,
  ),
  inviteMail(
    "ada@example.com",
    {
      url: new URL("/invite?token=sample-token", appUrl).toString(),
      inviter: "Grace",
      expiresAt: "2026-12-24T00:00:00.000Z",
    },
    lang,
  ),
  passwordChangedMail("ada@example.com", appUrl, lang),
  addPasskeyMail("ada@example.com", addPasskeyLink(appUrl, "sample-token"), lang),
  magicLinkMail("ada@example.com", `${appUrl}/api/auth/magic-link/verify?token=sample-token`, lang),
  changeEmailMail(
    "ada@example.com",
    {
      url: new URL("/api/auth/verify-email?token=sample", appUrl).toString(),
      newEmail: "ada@new.example",
    },
    lang,
  ),
  workspaceInviteMail(
    "ada@example.com",
    {
      url: new URL("/workspace-invite?id=sample", appUrl).toString(),
      workspace: "Acme",
      inviter: "Grace",
    },
    lang,
  ),
  notificationMail(
    "ada@example.com",
    {
      text: "grace@example.com accepted your invite.",
      url: new URL("/notifications", appUrl).toString(),
    },
    lang,
  ),
];
