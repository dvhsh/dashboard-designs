/**
 * @file from-request.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The locale of a request with no [locale] segment (a server action, an auth callback): the page it was sent from (Referer), then the NEXT_LOCALE cookie. next-intl sets that cookie only when someone switches language, so the page comes first.
 * @whererun [SERVER]
 */

import { cookies, headers } from "next/headers";
import { hasLocale } from "next-intl";
import { routing, stripLocale } from "./routing";

/**
 * The locale the request came from, if anything says.
 * @returns A served locale, or undefined outside a request or with nothing to go by.
 */
export const localeFromRequest = async (): Promise<string | undefined> => {
  try {
    const referer = (await headers()).get("referer");
    if (referer) return stripLocale(new URL(referer).pathname).locale;
  } catch {
    // No request (a test or a script), or a Referer that is not a URL.
  }
  try {
    const saved = (await cookies()).get("NEXT_LOCALE")?.value;
    if (hasLocale(routing.locales, saved)) return saved;
  } catch {
    // No request.
  }
  return undefined;
};
