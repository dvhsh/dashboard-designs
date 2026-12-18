/**
 * @file request.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description next-intl's per-request config: the locale from the [locale] root param (English when unknown) and its messages.
 * @whererun [SERVER]
 */

import { cookies } from "next/headers";
import { locale as rootLocale } from "next/root-params";
import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { loadMessages } from "./messages";
import { routing } from "./routing";

/**
 * The [locale] root param, or the NEXT_LOCALE cookie where there is none (a server action).
 * @returns The locale asked for, possibly not a served one.
 */
const fromRoute = async (): Promise<string | undefined> => {
  try {
    return await rootLocale();
  } catch {
    try {
      return (await cookies()).get("NEXT_LOCALE")?.value;
    } catch {
      return undefined;
    }
  }
};

// The locale is a root param ([locale]/layout.tsx is the root layout), so reading it keeps pages
// prerenderable under cacheComponents; no page has to call setRequestLocale.
export default getRequestConfig(async ({ locale: explicit }) => {
  const asked = explicit ?? (await fromRoute());
  const locale = hasLocale(routing.locales, asked) ? asked : routing.defaultLocale;
  return { locale, messages: await loadMessages(locale) };
});
