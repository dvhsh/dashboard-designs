/**
 * @file current-locale.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The locale of the request being served, where next-intl cannot always tell: server actions, route handlers and better-auth callbacks. The page's locale first, then the NEXT_LOCALE cookie, then English.
 * @whererun [SERVER]
 */

import { cookies } from "next/headers";
import { hasLocale } from "next-intl";
import { getLocale } from "next-intl/server";
import { routing } from "./routing";

/**
 * The locale to answer this request in.
 * @returns A served locale; English when nothing says otherwise.
 */
export const currentLocale = async (): Promise<string> => {
  try {
    return await getLocale();
  } catch {
    // No [locale] segment here (an action or a route handler): the cookie remembers the choice.
  }
  try {
    const saved = (await cookies()).get("NEXT_LOCALE")?.value;
    if (hasLocale(routing.locales, saved)) return saved;
  } catch {
    // Outside a request (a test, a script).
  }
  return routing.defaultLocale;
};
