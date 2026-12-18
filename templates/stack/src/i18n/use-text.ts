/**
 * @file use-text.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Shows text that may be a message key: errors and form messages travel from the server as keys (`errors.NOT_FOUND`), with any values as a query (`account.errors.passwordShort?min=8`). A key is translated; anything else (text from a library) shows as it came. Server code uses getText from get-text.ts.
 * @whererun [SHARED]
 */

import { useTranslations } from "next-intl";

/** Translates a key, or returns text that is not one unchanged. */
export type TextOf = (text: string | undefined, values?: Record<string, string | number>) => string;

/** The root translator, loosely typed: keys here arrive as plain strings. */
type Loose = { has: (key: string) => boolean; (key: string, values?: object): string };

/**
 * Build a TextOf from a root translator.
 * @param t A translator with no namespace.
 */
export const textOf =
  (t: Loose): TextOf =>
  (text, values) => {
    if (!text) return "";
    // A key that needs values carries them like a query: `account.errors.passwordShort?min=8`.
    const [key = "", query] = text.split("?", 2);
    if (!t.has(key)) return text;
    const carried = Object.fromEntries(new URLSearchParams(query ?? ""));
    return t(key, { ...carried, ...values });
  };

/** In a component: `const text = useText(); text(state.error)`. */
export const useText = (): TextOf => textOf(useTranslations() as unknown as Loose);
