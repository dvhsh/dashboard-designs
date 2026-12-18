/**
 * @file language-action.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Registers "Switch language to …" in the command palette for one language.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { useCommandAction } from "@/components/shared/command-actions-provider";
import { LOCALE_NAMES } from "@/i18n/routing";

/**
 * One palette action; renders nothing.
 * @param props.locale The language this action switches to.
 * @param props.go Switches the page to a locale.
 */
export const LanguageAction = ({
  locale,
  go,
}: {
  locale: string;
  go: (locale: string) => void;
}) => {
  const t = useTranslations("shell");
  useCommandAction({
    id: `language-${locale}`,
    label: t("switchTo", { name: LOCALE_NAMES[locale] ?? locale }),
    run: () => go(locale),
  });
  return null;
};
