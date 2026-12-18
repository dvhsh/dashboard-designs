/**
 * @file hover-menu.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A list whose items open submenus on hover, with menu aim: moving toward the open
 *   submenu across another item keeps it open. It follows the disclosure pattern: click or Enter
 *   opens a submenu, ArrowRight opens it and moves focus in, Escape or ArrowLeft closes it and
 *   returns focus to its item.
 * @whererun [CLIENT]
 */

"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";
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
  const [focusIn, setFocusIn] = useState(false);
  const submenu = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  // ArrowRight asks for focus in the submenu once it has rendered.
  useEffect(() => {
    if (focusIn && active) submenu.current?.focus();
  }, [focusIn, active]);
  // Escape or ArrowLeft inside the submenu closes it. One listener on the always-mounted box,
  // because the panel is not a control and mounts per item.
  const closeRef = useRef(() => {});
  useEffect(() => {
    const root = box.current;
    if (!root) return;
    const onKey = (e: KeyboardEvent) => {
      const inPanel = e.target instanceof Node && submenu.current?.contains(e.target);
      if (inPanel && (e.key === "Escape" || e.key === "ArrowLeft")) closeRef.current();
    };
    root.addEventListener("keydown", onKey);
    return () => root.removeEventListener("keydown", onKey);
  }, []);
  const close = () => {
    const opener = active;
    setActive(null);
    setFocusIn(false);
    box.current?.querySelector<HTMLElement>(`[data-item="${opener}"]`)?.focus();
  };
  closeRef.current = close;
  const aim = useMenuAim(submenu);
  const current = items.find((item) => item.id === active);
  return (
    <div
      ref={box}
      className={`relative flex items-start gap-2 ${className ?? ""}`}
      onPointerMove={(e) => aim.move({ x: e.clientX, y: e.clientY })}
      onPointerLeave={() => {
        aim.cancel();
        // Keyboard focus inside keeps it open.
        if (!box.current?.contains(document.activeElement)) setActive(null);
      }}
    >
      <ul className="flex flex-col">
        {items.map((item) => (
          <li key={item.id}>
            <Press
              data-item={item.id}
              aria-expanded={active === item.id}
              aria-controls={active === item.id ? `${id}-sub` : undefined}
              onPointerEnter={(e) =>
                aim.enter({ x: e.clientX, y: e.clientY }, () => setActive(item.id))
              }
              onClick={() => setActive(item.id)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") {
                  setActive(item.id);
                  setFocusIn(true);
                }
              }}
              className={`concentric flex min-h-6 w-full items-center px-3 text-start text-sm ${active === item.id ? "bg-secondary" : ""}`}
            >
              {item.label}
            </Press>
          </li>
        ))}
      </ul>
      {current ? (
        <div
          ref={submenu}
          id={`${id}-sub`}
          data-submenu=""
          tabIndex={-1}
          onPointerEnter={aim.cancel}
          className="surface-3 frame text-sm"
        >
          {current.submenu}
        </div>
      ) : null}
    </div>
  );
};
