/**
 * @file toaster.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Renders the toast store, mounted once in the root layout. Timers pause while the toasts are hovered or focused and while the tab is hidden; Escape closes the focused toast and gives focus back. Not a live region: toast() announces through the announcer.
 * @whererun [CLIENT]
 */

"use client";

import { AnimatePresence } from "motion/react";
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
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const sync = () => setHidden(document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);
  return hidden;
};

/** The toast stack. Render once, beside AnnouncerRegion. */
export const Toaster = () => {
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
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    const item = (e.target as HTMLElement).closest<HTMLElement>("[data-toast]");
    if (!item?.dataset.toast) return;
    e.preventDefault();
    dismiss(item.dataset.toast);
    setFocused(false);
    returnTo.current?.focus();
  };

  return (
    <ol
      ref={list}
      aria-label="Notifications"
      className="fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2 sm:right-4 sm:left-auto sm:w-full sm:max-w-md"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={onFocus}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} paused={hovered || focused || hidden} />
        ))}
      </AnimatePresence>
    </ol>
  );
};
