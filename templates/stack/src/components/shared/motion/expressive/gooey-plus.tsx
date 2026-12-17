/**
 * @file gooey-plus.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Gooey plus reveal (expressive): a round plus button turns into a cross and
 *   its actions bud off it along an arc, joined by an SVG goo filter while they move. A menu
 *   button: arrows move between actions, Escape closes and returns focus.
 * @whererun [CLIENT]
 */

"use client";

import { AnimatePresence, motion } from "motion/react";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { EXPRESSIVE, exitDuration, SLIDE_OFFSET } from "@/constants/motion";
import { Press } from "../press";
import { usePrefersReducedMotion } from "../use-prefers-reduced-motion";

/** One action in the reveal. */
export type GooeyAction = { label: string; onSelect: () => void };

/**
 * A plus button whose actions bud out of it.
 * @param props.label Accessible name of the plus, e.g. "Create".
 * @param props.actions The actions, nearest first.
 */
export const GooeyPlus = ({ label, actions }: { label: string; actions: GooeyAction[] }) => {
  const [open, setOpen] = useState(false);
  const plus = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const filter = useId();
  const root = useRef<HTMLDivElement>(null);
  const reduce = usePrefersReducedMotion();
  // A pointer press or focus outside shuts it.
  useEffect(() => {
    const el = root.current;
    if (!open || !el) return;
    const away = (event: PointerEvent) => {
      if (!el.contains(event.target as Node)) setOpen(false);
    };
    const left = (event: FocusEvent) => {
      if (!el.contains(event.relatedTarget as Node | null)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    el.addEventListener("focusout", left);
    return () => {
      document.removeEventListener("pointerdown", away);
      el.removeEventListener("focusout", left);
    };
  }, [open]);
  useEffect(() => {
    if (open) menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [open]);
  const close = () => {
    setOpen(false);
    plus.current?.focus();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const at = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === "Escape") close();
    else if (event.key === "ArrowDown" || event.key === "ArrowRight")
      items[(at + 1) % items.length]?.focus();
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft")
      items[(at - 1 + items.length) % items.length]?.focus();
    else return;
    event.preventDefault();
  };
  return (
    <div ref={root} className="relative inline-grid place-items-center">
      <svg aria-hidden="true" className="absolute size-0">
        <filter id={filter}>
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
          <feColorMatrix
            in="blur"
            values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 18 -7"
            result="goo"
          />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </svg>
      {open && (
        <div
          ref={menu}
          role="menu"
          aria-label={label}
          onKeyDown={onKeyDown}
          className={
            reduce
              ? "surface-3 frame absolute end-0 bottom-full mb-2 flex flex-col gap-2"
              : "absolute inset-0 grid place-items-center"
          }
          style={reduce ? undefined : { filter: `url(#${filter})` }}
        >
          <AnimatePresence>
            {actions.map((action, i) => {
              // Spread the actions on a quarter arc above and to the left.
              const angle = Math.PI + (i / Math.max(actions.length - 1, 1)) * (Math.PI / 2);
              const reach = reduce ? 0 : SLIDE_OFFSET * 2.5;
              return (
                <motion.button
                  key={action.label}
                  type="button"
                  role="menuitem"
                  className="bg-accent text-accent-fg col-start-1 row-start-1 rounded-full px-3 py-1 text-sm whitespace-nowrap"
                  initial={{ x: 0, y: 0, scale: reduce ? 1 : 0.4, opacity: 0 }}
                  animate={{
                    x: Math.cos(angle) * reach,
                    y: Math.sin(angle) * reach,
                    scale: 1,
                    opacity: 1,
                    transition: EXPRESSIVE.spring,
                  }}
                  exit={{
                    x: 0,
                    y: 0,
                    scale: reduce ? 1 : 0.4,
                    opacity: 0,
                    transition: { duration: exitDuration(EXPRESSIVE.duration) },
                  }}
                  onClick={() => {
                    action.onSelect();
                    close();
                  }}
                >
                  {action.label}
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>
      )}
      <Press
        ref={plus}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="bg-accent text-accent-fg relative grid size-6 place-items-center rounded-full text-lg"
      >
        <motion.span
          aria-hidden="true"
          animate={{ rotate: open ? 45 : 0 }}
          transition={EXPRESSIVE.spring}
        >
          +
        </motion.span>
      </Press>
    </div>
  );
};
