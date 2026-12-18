/**
 * @file toaster.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Renders the toast store, mounted once in the root layout. Timers pause while the toasts are hovered or focused and while the tab is hidden; Escape closes the focused toast and gives focus back. Not a live region: toast() announces through the announcer.
 * @whererun [CLIENT]
 */

"use client";

import { AnimatePresence } from "motion/react";
import { useTranslations } from "next-intl";
import {
  type FocusEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ToastItem } from "@/components/shared/motion/toast-item";
import { dismiss, getToasts, subscribe, type Toast } from "@/lib/feedback/toast-store";

const NONE: readonly Toast[] = [];

const useHidden = (): boolean => {
  const [hidden, setHidden] = useState(() => typeof document !== "undefined" && document.hidden);
  useEffect(() => {
    const sync = () => setHidden(document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);
  return hidden;
};

/**
 * The toast stack: collapsed, toasts sit behind the newest, smaller and higher; hover or focus
 * fans them into a list and pauses their timers. Render once, beside AnnouncerRegion.
 */
export const Toaster = () => {
  const t = useTranslations("shell");
  const toasts = useSyncExternalStore(subscribe, getToasts, () => NONE);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const hidden = useHidden();
  const list = useRef<HTMLOListElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  const inside = (node: unknown) => node instanceof Node && Boolean(list.current?.contains(node));

  const onFocus = (e: FocusEvent) => {
    if (!inside(e.relatedTarget))
      returnTo.current = e.relatedTarget instanceof HTMLElement ? e.relatedTarget : null;
    setFocused(true);
  };
  const onBlur = (e: FocusEvent) => {
    if (!inside(e.relatedTarget)) setFocused(false);
  };
  /** Focus back where it came from; if that is gone (a deleted row's button), to <main>. */
  const giveBackFocus = () => {
    setFocused(false);
    const target = returnTo.current?.isConnected
      ? returnTo.current
      : document.querySelector("main");
    if (target && target === document.querySelector("main") && !target.hasAttribute("tabindex"))
      target.setAttribute("tabindex", "-1");
    target?.focus();
  };
  /** Close a toast from inside it; a removed node fires no blur, so focus is handed back here. */
  const close = (id: string) => {
    const had = inside(document.activeElement);
    dismiss(id);
    if (had) giveBackFocus();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    const item = (e.target as HTMLElement).closest<HTMLElement>("[data-toast]");
    if (!item?.dataset.toast) return;
    e.preventDefault();
    close(item.dataset.toast);
  };

  // A removed toast fires no mouseleave or blur: re-check whenever the stack changes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: toasts is the trigger, not an input.
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    if (!el.contains(document.activeElement)) setFocused(false);
    if (!el.matches(":hover")) setHovered(false);
  }, [toasts]);

  const expanded = hovered || focused;
  return (
    <ol
      ref={list}
      aria-label={t("notifications")}
      data-expanded={String(expanded)}
      className={`above-bottom-bar fixed inset-x-4 bottom-4 z-50 sm:right-4 sm:left-auto sm:w-full sm:max-w-md ${expanded ? "flex flex-col gap-2" : "grid items-end"}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={onFocus}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
    >
      <AnimatePresence initial={false}>
        {toasts.map((t, index) => (
          <ToastItem
            key={t.id}
            toast={t}
            depth={expanded ? 0 : toasts.length - 1 - index}
            paused={expanded || hidden}
            onClose={close}
          />
        ))}
      </AnimatePresence>
    </ol>
  );
};
