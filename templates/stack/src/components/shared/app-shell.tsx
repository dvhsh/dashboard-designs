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
import { TabBar } from "./tab-bar";

/**
 * Frame for every dashboard page. Pages render their own `<main id="main">`.
 * @param props.children The page.
 * @param props.status Shown in the phone header and atop the sidebar (the data tier puts its notification bell here).
 */
export const AppShell = ({ children, status }: { children: ReactNode; status?: ReactNode }) => {
  const t = useTranslations();
  return (
    <div className="min-h-svh lg:flex">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:p-3"
      >
        {t("shell.skip")}
      </a>
      <header className="border-border flex items-center gap-3 border-b px-4 py-1 lg:hidden">
        <NavDrawer />
        {status ? <div className="ms-auto">{status}</div> : null}
      </header>
      <aside className="border-border hidden w-3xs shrink-0 border-r p-4 lg:block">
        {status ? <div className="mb-4">{status}</div> : null}
        <nav aria-label={t("shell.mainNav")}>
          <NavList />
        </nav>
        <footer className="mt-6 flex flex-col gap-3 text-sm">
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
