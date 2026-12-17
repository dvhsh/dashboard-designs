/**
 * @file toast-store.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Toast store with no framework: toast() adds, dismiss() removes, Toaster reads it with useSyncExternalStore. Every toast is announced; errors assertively and with no timeout.
 * @whererun [CLIENT]
 */

import { TOAST_DURATION_MS, TOAST_LIMIT } from "@/constants/feedback";
import { announce } from "@/lib/feedback/announce";

/** What a toast reports. Errors stay until dismissed. */
export type ToastKind = "info" | "success" | "error";

/** One toast. */
export type Toast = {
  id: string;
  message: string;
  kind: ToastKind;
  /** One button beside the message, such as Undo. Pressing it also dismisses the toast. */
  action?: { label: string; run: () => void };
  /** Milliseconds before it closes; null stays until dismissed (or closed by its owner). */
  duration: number | null;
  /** Runs once when the toast closes for any reason. */
  onClose?: () => void;
  /** Runs when the user hovers or focuses the toasts, or the tab hides. */
  onPause?: () => void;
  /** Runs when that ends. */
  onResume?: () => void;
};

/** Options for toast. */
export type ToastOptions = Partial<Omit<Toast, "id" | "message">>;

let toasts: readonly Toast[] = [];
let nextId = 0;
const listeners = new Set<() => void>();

const set = (next: readonly Toast[]) => {
  toasts = next;
  for (const listener of listeners) listener();
};

/**
 * Show a toast and announce its message.
 * @returns The toast's id, for dismiss.
 */
export const toast = (message: string, options: ToastOptions = {}): string => {
  const kind = options.kind ?? "info";
  const id = `toast-${++nextId}`;
  const entry: Toast = {
    ...options,
    id,
    message,
    kind,
    duration:
      options.duration !== undefined
        ? options.duration
        : kind === "error"
          ? null
          : TOAST_DURATION_MS,
  };
  announce(message, { assertive: kind === "error" });
  let next = [entry, ...toasts];
  const closed: Toast[] = [];
  while (next.length > TOAST_LIMIT) {
    const oldest = next.findLast((t) => t.kind !== "error");
    if (!oldest) break;
    next = next.filter((t) => t !== oldest);
    closed.push(oldest);
  }
  set(next);
  for (const t of closed) t.onClose?.();
  return id;
};

/** Close a toast. Unknown or already closed ids do nothing. */
export const dismiss = (id: string): void => {
  const found = toasts.find((t) => t.id === id);
  if (!found) return;
  set(toasts.filter((t) => t !== found));
  found.onClose?.();
};

/** Listen for changes; returns the unsubscribe. */
export const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** The toasts on screen, newest first. Same array until something changes. */
export const getToasts = (): readonly Toast[] => toasts;

/** Clear every toast without running onClose. For tests. */
export const resetToasts = (): void => set([]);
