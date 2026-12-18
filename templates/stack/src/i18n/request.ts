/**
 * @file request.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description next-intl's per-request config: the locale from the URL (English when unknown) and its messages.
 * @whererun [SERVER]
 */

import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { loadMessages } from "./messages";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale, locale: explicit }) => {
  const asked = explicit ?? (await requestLocale);
  const locale = hasLocale(routing.locales, asked) ? asked : routing.defaultLocale;
  return { locale, messages: await loadMessages(locale) };
});
