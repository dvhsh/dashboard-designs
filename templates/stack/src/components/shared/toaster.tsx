/**
 * @file toaster.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Renders the toast store, mounted once in the root layout. Timers pause while the toasts are hovered or focused and while the tab is hidden; Escape closes the focused toast and gives focus back. Not a live region: toast() announces through the announcer.
 * @whererun [CLIENT]
 */

"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  type FocusEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Press } from "@/components/shared/motion/press";
import { usePrefersReducedMotion } from "@/components/shared/motion/use-prefers-reduced-motion";
import { EASED, RISE_OFFSET } from "@/constants/motion";
import { dismiss, getToasts, subscribe, type Toast } from "@/lib/feedback/toast-store";

const KIND_CLASS: Record<Toast["kind"], string> = {
  info: "",
  success: "border-success",
  error: "border-danger",
};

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

const ToastItem = ({ toast, paused }: { toast: Toast; paused: boolean }) => {
  const remaining = useRef(toast.duration);
  const wasPaused = useRef(false);
  const reduce = usePrefersReducedMotion();

  useEffect(() => {
    if (paused) {
      if (!wasPaused.current) {
        wasPaused.current = true;
        toast.onPause?.();
      }
      return;
    }
    if (wasPaused.current) {
      wasPaused.current = false;
      toast.onResume?.();
    }
    if (remaining.current === null) return;
    const start = Date.now();
    const timer = setTimeout(() => dismiss(toast.id), remaining.current);
    return () => {
      clearTimeout(timer);
      if (remaining.current !== null)
        remaining.current = Math.max(0, remaining.current - (Date.now() - start));
    };
  }, [paused, toast]);

  return (
    <motion.li
      layout={!reduce}
      initial={{ opacity: 0, y: reduce ? 0 : RISE_OFFSET }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={EASED}
      data-toast={toast.id}
      className={`surface-3 frame rounded-3 flex items-center gap-3 border px-4 py-3 text-sm ${KIND_CLASS[toast.kind]}`}
    >
      <p className="flex-1">{toast.message}</p>
      {toast.action && (
        <Press
          className="concentric text-accent px-2 py-1 font-medium"
          onClick={() => {
            toast.action?.run();
            dismiss(toast.id);
          }}
        >
          {toast.action.label}
        </Press>
      )}
      <Press
        aria-label="Dismiss"
        className="concentric text-muted-fg px-2 py-1"
        onClick={() => dismiss(toast.id)}
      >
        ×
      </Press>
    </motion.li>
  );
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
      className="fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2 sm:inset-x-auto sm:right-4 sm:w-96"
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
