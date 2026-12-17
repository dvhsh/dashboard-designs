/**
 * @file nav-drawer.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The phone menu: a Menu button that opens the page list in a sheet from the start edge; any page change closes it.
 * @whererun [CLIENT]
 */

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Press } from "@/components/shared/motion/press";
import { Sheet } from "@/components/shared/motion/sheet";
import { NavList } from "./nav-list";

/** Menu button and drawer. */
export const NavDrawer = () => {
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
        aria-label="Menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="concentric grid size-6 place-items-center text-lg"
      >
        ☰
      </Press>
      <Sheet open={open} onClose={() => setOpen(false)} title="Menu" side="start">
        <nav aria-label="Main">
          <NavList onNavigate={() => setOpen(false)} />
        </nav>
        <footer className="mt-6 text-sm">
          <Link href="/accessibility" className="text-muted-fg" onClick={() => setOpen(false)}>
            Accessibility
          </Link>
        </footer>
      </Sheet>
    </>
  );
};
