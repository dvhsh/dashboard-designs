/**
 * @file language-picker.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A labelled select of languages, each in its own name, and one palette action per other language. Choosing one keeps the page and switches its locale; next-intl's cookie remembers it.
 * @whererun [CLIENT]
 */

"use client";

import { useLocale, useTranslations } from "next-intl";
import { LanguageAction } from "@/components/shared/language-action";
import { Select } from "@/components/ui/select";
import { usePathname, useRouter } from "@/i18n/navigation";
import { LOCALE_NAMES } from "@/i18n/routing";

/**
 * The picker.
 * @param props.choices The languages to offer, two or more.
 */
export const LanguagePicker = ({ choices }: { choices: string[] }) => {
  const t = useTranslations("shell");
  const current = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const go = (locale: string) => router.replace(pathname, { locale });
  return (
    <>
      <Select
        aria-label={t("language")}
        value={current}
        onChange={(e) => go(e.target.value)}
        className="w-full"
      >
        {choices.map((l) => (
          <option key={l} value={l} lang={l}>
            {LOCALE_NAMES[l] ?? l}
          </option>
        ))}
      </Select>
      {choices
        .filter((l) => l !== current)
        .map((l) => (
          <LanguageAction key={l} locale={l} go={go} />
        ))}
    </>
  );
};
