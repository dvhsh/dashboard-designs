/**
 * @file hover-menu.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A menu whose items open submenus on hover, with menu aim: moving toward the open
 *   submenu across another item keeps it open. Click and keyboard (Enter, ArrowRight) open it too.
 * @whererun [CLIENT]
 */

"use client";

import { type ReactNode, useRef, useState } from "react";
import { useMenuAim } from "@/lib/ui/menu-aim";
import { Press } from "./press";

/** One item and the submenu it opens. */
export type HoverMenuItem = { id: string; label: ReactNode; submenu: ReactNode };

/**
 * A vertical list of items, each opening its submenu beside the list.
 * @param props.items The items, in order.
 * @param props.className Classes for the outer box.
 */
export const HoverMenu = ({ items, className }: { items: HoverMenuItem[]; className?: string }) => {
  const [active, setActive] = useState<string | null>(null);
  const submenu = useRef<HTMLDivElement>(null);
  const aim = useMenuAim(submenu);
  const current = items.find((item) => item.id === active);
  return (
    <div
      className={`relative flex items-start gap-2 ${className ?? ""}`}
      onPointerMove={(e) => aim.move({ x: e.clientX, y: e.clientY })}
      onPointerLeave={() => {
        aim.cancel();
        setActive(null);
      }}
    >
      <ul className="flex flex-col">
        {items.map((item) => (
          <li key={item.id}>
            <Press
              aria-expanded={active === item.id}
              aria-haspopup="true"
              onPointerEnter={(e) =>
                aim.enter({ x: e.clientX, y: e.clientY }, () => setActive(item.id))
              }
              onClick={() => setActive(item.id)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") setActive(item.id);
              }}
              className={`concentric flex min-h-6 w-full items-center px-3 text-start text-sm ${active === item.id ? "bg-secondary" : ""}`}
            >
              {item.label}
            </Press>
          </li>
        ))}
      </ul>
      {current ? (
        <div ref={submenu} onPointerEnter={aim.cancel} className="surface-3 frame text-sm">
          {current.submenu}
        </div>
      ) : null}
    </div>
  );
};
