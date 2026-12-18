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
  de: "Deutsch",
  es: "Español",
  fr: "Français",
  it: "Italiano",
  ja: "日本語",
  ko: "한국어",
  nl: "Nederlands",
  pl: "Polski",
  pt: "Português",
  "zh-CN": "简体中文",
  [PSEUDO]: "Ƥšéúđó",
};

/**
 * The locales a build serves: English first, then I18N_LOCALES in order, deduplicated, then
 * en-XA outside production. en-XA in the list is dropped in production. The benches build for
 * production and check en-XA, so I18N_PSEUDO=bench adds it there. Only that exact value counts,
 * so a guessed "true" does nothing; a real deployment never sets it.
 * @param raw - I18N_LOCALES, a comma list
 * @param nodeEnv - NODE_ENV
 * @param pseudo - I18N_PSEUDO ("bench" adds en-XA to a production build)
 * @returns the locale codes
 */
export const enabledLocales = (raw: string, nodeEnv: string, pseudo = "false"): string[] => {
  const listed = raw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s && s !== PSEUDO);
  const out = [...new Set(["en", ...listed])];
  return nodeEnv === "production" && pseudo !== "bench" ? out : [...out, PSEUDO];
};

// Read from process.env directly: the proxy imports routing, and @/lib/env is server-only.
export const routing = defineRouting({
  locales: enabledLocales(
    process.env.I18N_LOCALES ?? "en",
    process.env.NODE_ENV ?? "development",
    process.env.I18N_PSEUDO,
  ),
  defaultLocale: "en",
  localePrefix: "as-needed",
});

/** One of the served locales. */
export type Locale = (typeof routing.locales)[number];

/**
 * Split the locale prefix off a pathname. An unprefixed path is English.
 * @param pathname - the URL pathname, e.g. `/de/records`
 * @returns the locale and the path without it (`/` when nothing is left)
 */
export const stripLocale = (pathname: string): { locale: string; path: string } => {
  const first = pathname.split("/")[1] ?? "";
  if (first === routing.defaultLocale || !routing.locales.includes(first)) {
    return { locale: routing.defaultLocale, path: pathname };
  }
  return { locale: first, path: pathname.slice(first.length + 1) || "/" };
};

/**
 * A locale-free path as that locale serves it: English unprefixed, others under `/<locale>`.
 * For code outside React (the proxy, mail links); components use `@/i18n/navigation`.
 * @param locale - the locale
 * @param path - a path starting with `/`
 * @returns the localized path
 */
export const localePath = (locale: string, path: string): string =>
  locale === routing.defaultLocale ? path : `/${locale}${path === "/" ? "" : path}`;

/** Languages written right to left, by their language subtag. */
const RTL = new Set(["ar", "fa", "he", "ur"]);

/**
 * The writing direction for `<html dir>`.
 * @param locale - a locale code such as `de` or `ar-EG`
 * @returns `rtl` for right-to-left languages, else `ltr`
 */
export const dirOf = (locale: string): "ltr" | "rtl" =>
  RTL.has(locale.split("-")[0] ?? "") ? "rtl" : "ltr";
