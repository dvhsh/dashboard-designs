/**
 * @file text.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Email text in the recipient's locale: a translator for the email namespace, built outside React (mail renders on the server, with no provider).
 * @whererun [SERVER]
 */

import { createTranslator } from "next-intl";
import { ENGLISH } from "@/i18n/english";
import { loadMessages } from "@/i18n/messages";

/** Formats a message from the `email` namespace. */
export type EmailText = (key: string, values?: Record<string, string | number>) => string;

/** What every mail builder needs to write in the recipient's language. */
export type MailLang = { t: EmailText; locale: string };

/**
 * A MailLang for messages already loaded.
 * @param locale The recipient's locale.
 * @param messages Every namespace, the email one among them.
 */
const build = (locale: string, messages: typeof ENGLISH): MailLang => {
  const t = createTranslator({ locale, messages, namespace: "email" });
  return { locale, t: (key, values) => t(key as never, values as never) };
};

/** English mail text, for tests and for code with no request. */
export const ENGLISH_MAIL: MailLang = build("en", ENGLISH);

/**
 * Mail text in a locale, English underneath missing keys.
 * @param locale The recipient's locale (`currentLocale()` for the person making the request).
 */
export const mailLang = async (locale: string): Promise<MailLang> =>
  locale === "en" ? ENGLISH_MAIL : build(locale, (await loadMessages(locale)) as typeof ENGLISH);
