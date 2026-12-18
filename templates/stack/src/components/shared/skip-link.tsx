/**
 * @file skip-link.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description "Skip to content": the first stop on every dashboard page. It moves focus to the main region that shows; a plain `#main` jump could land on a hidden page Next keeps mounted.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { visibleMain } from "@/utils/visible-main";

/** The skip link. Without JavaScript the `#main` href still works. */
export const SkipLink = () => {
  const t = useTranslations("shell");
  return (
    // biome-ignore lint/a11y/useValidAnchor: a real link to #main; the click only picks the main that shows
    <a
      href="#main"
      onClick={(e) => {
        const main = visibleMain();
        if (!main) return;
        e.preventDefault();
        main.focus();
      }}
      className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:p-3"
    >
      {t("skip")}
    </a>
  );
};
