/**
 * @file tab-bar.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The phone tab bar: the NAV items marked `tab` (the first four), fixed to the bottom
 *   below lg, clear of the home indicator. The page keeps room for it through `--bottom-bar-h`.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { NAV } from "@/constants/nav";
import { Link, usePathname } from "@/i18n/navigation";
import { isCurrent } from "./nav-link";

/** The most tabs a phone bar holds before labels crowd. */
const MAX_TABS = 4;

/** Bottom tab bar for phones; hidden on wide screens, where the sidebar shows. */
export const TabBar = () => {
  const t = useTranslations();
  const pathname = usePathname();
  const tabs = NAV.filter((item) => item.tab).slice(0, MAX_TABS);
  return (
    <nav
      aria-label={t("shell.tabs")}
      className="tab-bar surface-2 fixed inset-x-0 bottom-0 z-30 lg:hidden"
    >
      <ul className="flex">
        {tabs.map((item) => {
          const current = isCurrent(pathname, item.href);
          return (
            <li key={item.href} className="flex flex-1">
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={`flex min-h-6 flex-1 items-center justify-center px-2 text-xs ${current ? "text-accent font-semibold" : "text-muted-fg"}`}
              >
                {t(item.label)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
