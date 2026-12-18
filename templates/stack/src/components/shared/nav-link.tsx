/**
 * @file nav-link.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description One nav link, marked with aria-current when it is the page showing (or a page below it).
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import type { NavItem } from "@/constants/nav";
import { Link, usePathname } from "@/i18n/navigation";

/** True when `pathname` is `href` or a page below it. */
export const isCurrent = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

const LINK = "concentric flex min-h-6 flex-1 items-center px-3 text-sm";

/**
 * One link, marked when it is the page showing. Exact match for a parent with children.
 * @param props.item The page.
 * @param props.exact Mark only the page itself, not pages below it.
 * @param props.onNavigate Called when the link is followed.
 */
export const NavLink = ({
  item,
  exact,
  onNavigate,
}: {
  item: NavItem;
  exact?: boolean;
  onNavigate?: () => void;
}) => {
  const t = useTranslations();
  const pathname = usePathname();
  const current = exact ? pathname === item.href : isCurrent(pathname, item.href);
  return (
    <Link
      href={item.href}
      aria-current={current ? "page" : undefined}
      onClick={onNavigate}
      className={`${LINK} ${current ? "bg-secondary text-fg font-medium" : "text-muted-fg hover:text-fg"}`}
    >
      {t(item.label)}
    </Link>
  );
};
