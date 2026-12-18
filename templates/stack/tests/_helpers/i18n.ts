/**
 * @file i18n.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description English translators for tests of code that takes a translate function (library code that stays free of React).
 * @whererun [SHARED]
 */

import { createTranslator } from "next-intl";
import { ENGLISH } from "@/i18n/english";

/**
 * A loosely typed English translator for one namespace, as library code receives it.
 * @param namespace Dotted namespace, e.g. `charts.summary`; none for full keys.
 * @returns `(key, values) => text`.
 */
export const english = (namespace?: string) => {
  const t = createTranslator({ locale: "en", messages: ENGLISH, namespace: namespace as never });
  return (key: string, values?: Record<string, string | number>) =>
    t(key as never, values as never) as string;
};
