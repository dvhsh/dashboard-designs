/**
 * @file app-shell.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The dashboard frame: a skip link, a sidebar with the pages on wide screens, and below lg a header with the Menu drawer and a bottom tab bar.
 * @whererun [SERVER]
 */

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { LegalLinks } from "@/components/shared/legal/legal-links";
import { Link } from "@/i18n/navigation";
import { LanguageMenu } from "./language-menu";
import { NavDrawer } from "./nav-drawer";
import { NavList } from "./nav-list";
import { SkipLink } from "./skip-link";
import { TabBar } from "./tab-bar";

/**
 * Frame for every dashboard page. Pages render their own `<main id="main">`.
 * @param props.children The page.
 * @param props.status Shown in the phone header and atop the sidebar (the data tier puts its notification bell here).
 * @param props.account Who is signed in, at the foot of the sidebar and the phone drawer (the data tier's account menu).
 */
export const AppShell = ({
  children,
  status,
  account,
}: {
  children: ReactNode;
  status?: ReactNode;
  account?: ReactNode;
}) => {
  const t = useTranslations();
  return (
    <div className="min-h-svh lg:flex">
      <SkipLink />
      <header className="border-border flex items-center gap-3 border-b px-4 py-1 lg:hidden">
        <NavDrawer account={account} />
        {status ? <div className="ms-auto flex items-center">{status}</div> : null}
      </header>
      {/* As tall as the screen and stuck to it: the footer stays at the bottom, a long page list scrolls. */}
      <aside className="border-border sticky top-0 hidden h-svh w-3xs shrink-0 flex-col overflow-y-auto border-r p-4 lg:flex">
        {status ? <div className="mb-4">{status}</div> : null}
        <nav aria-label={t("shell.mainNav")} className="-m-1 min-h-8 flex-1 overflow-y-auto p-1">
          <NavList />
        </nav>
        <footer className="flex shrink-0 flex-col gap-3 pt-4 text-sm">
          {account}
          <LanguageMenu />
          <Link href="/accessibility" className="text-muted-fg">
            {t("nav.accessibility")}
          </Link>
          <LegalLinks />
        </footer>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
      <TabBar />
    </div>
  );
};
