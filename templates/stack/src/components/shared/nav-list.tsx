/**
 * @file nav-list.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The app's pages as links, the current one marked; shared by the sidebar and the phone drawer.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { NAV } from "@/constants/nav";
import { Link, usePathname } from "@/i18n/navigation";

/** True when `pathname` is `href` or a page below it. */
const isCurrent = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/**
 * The page list.
 * @param props.onNavigate Called when a link is followed (the drawer closes on it).
 */
export const NavList = ({ onNavigate }: { onNavigate?: () => void }) => {
  const t = useTranslations();
  const pathname = usePathname();
  return (
    <ul className="flex flex-col gap-1">
      {NAV.map((item) => {
        const current = isCurrent(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={current ? "page" : undefined}
              onClick={onNavigate}
              className={`concentric flex min-h-6 items-center px-3 text-sm ${current ? "bg-secondary text-fg font-medium" : "text-muted-fg hover:text-fg"}`}
            >
              {t(item.label)}
            </Link>
          </li>
        );
      })}
    </ul>
  );
};
