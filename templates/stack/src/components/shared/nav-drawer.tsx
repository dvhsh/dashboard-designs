/**
 * @file nav-drawer.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The phone menu: a Menu button that opens the page list in a sheet from the start edge (sections open as a second layer); any page change closes it.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import { Press } from "@/components/shared/motion/press";
import { Sheet } from "@/components/shared/motion/sheet";
import { Link, usePathname } from "@/i18n/navigation";
import { LanguageMenu } from "./language-menu";
import { NavList } from "./nav-list";

/**
 * Menu button and drawer.
 * @param props.account Who is signed in, shown at the foot of the drawer.
 */
export const NavDrawer = ({ account }: { account?: ReactNode }) => {
  const t = useTranslations();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(pathname);
  // A page change (a link, Back, the palette) closes the drawer.
  if (seen !== pathname) {
    setSeen(pathname);
    setOpen(false);
  }
  return (
    <>
      <Press
        aria-label={t("shell.menu")}
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="concentric grid size-6 place-items-center text-lg"
      >
        ☰
      </Press>
      <Sheet open={open} onClose={() => setOpen(false)} title={t("shell.menu")} side="start">
        <nav aria-label={t("shell.mainNav")}>
          <NavList layered onNavigate={() => setOpen(false)} />
        </nav>
        <footer className="mt-auto flex flex-col gap-3 pt-4 text-sm">
          {account}
          <LanguageMenu />
          <Link href="/accessibility" className="text-muted-fg" onClick={() => setOpen(false)}>
            {t("nav.accessibility")}
          </Link>
        </footer>
      </Sheet>
    </>
  );
};
