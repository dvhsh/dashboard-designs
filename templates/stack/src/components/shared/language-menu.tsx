/**
 * @file language-menu.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The language picker's gate: nothing while the app serves a single real language (the en-XA test language does not count), else the picker.
 * @whererun [CLIENT]
 */

"use client";

import { LanguagePicker } from "@/components/shared/language-picker";
import { PSEUDO, routing } from "@/i18n/routing";

/**
 * The languages a person can pick: every served locale but the test language.
 * @param locales Served locales.
 */
export const realLocales = (locales: readonly string[]): string[] =>
  locales.filter((l) => l !== PSEUDO);

/**
 * The picker, when there is more than one language to pick.
 * @param props.locales Served locales; the app's own by default.
 */
export const LanguageMenu = ({ locales = routing.locales }: { locales?: readonly string[] }) => {
  const choices = realLocales(locales);
  return choices.length < 2 ? null : <LanguagePicker choices={choices} />;
};
