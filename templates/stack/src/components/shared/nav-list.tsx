/**
 * @file nav-list.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The app's pages as links, the current one marked; shared by the sidebar and the phone
 *   drawer. In the sidebar an item's children list under it; in the drawer (`layered`) they open as
 *   a second layer with a Back button, and focus follows the layer.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { MenuMorph } from "@/components/shared/motion/menu-morph";
import { Press } from "@/components/shared/motion/press";
import { NAV } from "@/constants/nav";
import { NavLink } from "./nav-link";

/**
 * The page list.
 * @param props.onNavigate Called when a link is followed (the drawer closes on it).
 * @param props.layered Open children as a second layer (the phone drawer) instead of inline.
 */
export const NavList = ({
  onNavigate,
  layered,
}: {
  onNavigate?: () => void;
  layered?: boolean;
}) => {
  const t = useTranslations();
  const [layer, setLayer] = useState<string | null>(null);
  const back = useRef<HTMLButtonElement>(null);
  const opener = useRef<string | null>(null);
  const root = useRef<HTMLUListElement>(null);
  // Focus follows the layer: into a layer lands on Back, out of one returns to its opener.
  useEffect(() => {
    if (layer) back.current?.focus();
    else if (opener.current)
      root.current
        ?.querySelector<HTMLButtonElement>(`[data-layer-opener="${opener.current}"]`)
        ?.focus();
  }, [layer]);

  const top = (
    <ul ref={root} className="flex flex-col gap-1">
      {NAV.map((item) => (
        <li key={item.href}>
          <div className="flex items-center gap-1">
            <NavLink item={item} exact={!layered && !!item.children} onNavigate={onNavigate} />
            {layered && item.children ? (
              <Press
                aria-label={t("shell.openSection", { label: t(item.label) })}
                data-layer-opener={item.href}
                onClick={() => {
                  opener.current = item.href;
                  setLayer(item.href);
                }}
                className="concentric text-muted-fg grid size-6 place-items-center"
              >
                <span aria-hidden="true" className="rtl:-scale-x-100">
                  ›
                </span>
              </Press>
            ) : null}
          </div>
          {!layered && item.children ? (
            <ul className="border-border ms-3 mt-1 flex flex-col gap-1 border-s ps-2">
              {item.children.map((child) => (
                <li key={child.href} className="flex">
                  <NavLink item={child} onNavigate={onNavigate} />
                </li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ul>
  );
  if (!layered) return top;

  const parent = NAV.find((item) => item.href === layer);
  const panels: Record<string, ReactNode> = { root: top };
  if (parent?.children)
    panels[parent.href] = (
      <div className="flex flex-col gap-2">
        <Press
          ref={back}
          onClick={() => setLayer(null)}
          className="concentric text-muted-fg flex min-h-6 items-center gap-2 px-3 text-sm"
        >
          <span aria-hidden="true" className="rtl:-scale-x-100">
            ‹
          </span>
          {t("shell.back")}
        </Press>
        <ul className="flex flex-col gap-1">
          <li className="flex">
            <NavLink item={parent} exact onNavigate={onNavigate} />
          </li>
          {parent.children.map((child) => (
            <li key={child.href} className="flex">
              <NavLink item={child} onNavigate={onNavigate} />
            </li>
          ))}
        </ul>
      </div>
    );
  return <MenuMorph panel={parent ? parent.href : "root"} panels={panels} />;
};
