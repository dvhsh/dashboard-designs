/**
 * @file routing.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Which locales the app serves. English is the default and stays unprefixed (/overview); other locales get a prefix (/de/overview). The NEXT_LOCALE cookie remembers the last one picked. en-XA exists outside production only.
 * @whererun [SHARED]
 */

import { defineRouting } from "next-intl/routing";

/** The test language: generated from English, served outside production only. */
export const PSEUDO = "en-XA";

/**
 * Each locale's name in its own language, for the language menu. Add one with its locale.
 * Not translated: a reader looks for their language by the name they know it by.
 */
export const LOCALE_NAMES: Record<string, string> = {
  en: "English",
  [PSEUDO]: "Ƥšéúđó",
};

/**
 * The locales a build serves: English first, then I18N_LOCALES in order, deduplicated, then
 * en-XA outside production. en-XA in the list is dropped in production.
 * @param raw - I18N_LOCALES, a comma list
 * @param nodeEnv - NODE_ENV
 * @returns the locale codes
 */
export const enabledLocales = (raw: string, nodeEnv: string): string[] => {
  const listed = raw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s && s !== PSEUDO);
  const out = [...new Set(["en", ...listed])];
  return nodeEnv === "production" ? out : [...out, PSEUDO];
};

// Read from process.env directly: the proxy imports routing, and @/lib/env is server-only.
export const routing = defineRouting({
  locales: enabledLocales(process.env.I18N_LOCALES ?? "en", process.env.NODE_ENV ?? "development"),
  defaultLocale: "en",
  localePrefix: "as-needed",
});

/** One of the served locales. */
export type Locale = (typeof routing.locales)[number];
