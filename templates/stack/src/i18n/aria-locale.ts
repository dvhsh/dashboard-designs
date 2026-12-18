/**
 * @file aria-locale.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The locale React Aria formats with. The pseudo-locale is not a real one, so it reads as English.
 * @whererun [SHARED]
 */

import { PSEUDO } from "@/i18n/routing";

/**
 * The locale to hand React Aria's `I18nProvider`.
 * @param locale next-intl's locale.
 */
export const ariaLocale = (locale: string): string => (locale === PSEUDO ? "en" : locale);
