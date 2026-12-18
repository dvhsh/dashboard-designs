/**
 * @file use-undo-toast.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Delete with Undo: the item hides at once and a toast offers Undo until UNDO_TIMEOUT_MS passes. Hovering or focusing the toasts holds the delete; a failed delete brings the item back with an error toast.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { useCallback, useRef } from "react";
import { useUndoableRemoval } from "@/components/shared/motion/use-undoable-removal";
import { announce } from "@/lib/feedback/announce";
import { dismiss, toast } from "@/lib/feedback/toast-store";

/** What useUndoToast returns. */
export type UndoToast<T> = {
  /** Hide `item` and show its Undo toast. */
  remove: (item: T) => void;
  /** True while `item` is hidden and can still be undone. */
  isPending: (item: T) => boolean;
};

/**
 * Undoable delete with a toast.
 * @param options.getId Stable id of an item.
 * @param options.getLabel What the toast calls the item ("Invoice 12").
 * @param options.onCommit Deletes for real once the window closes. A rejected promise restores the item.
 */
export const useUndoToast = <T>({
  getId,
  getLabel,
  onCommit,
}: {
  getId: (item: T) => string;
  getLabel: (item: T) => string;
  onCommit: (item: T) => unknown;
}): UndoToast<T> => {
  const t = useTranslations("feedback");
  const toasts = useRef(new Map<string, string>());
  const label = useRef(getLabel);
  label.current = getLabel;
  const commit = useRef(onCommit);
  commit.current = onCommit;
  const id = useRef(getId);
  id.current = getId;

  const removal = useUndoableRemoval<T>({
    getId,
    onCommit: (item) => {
      const toastId = toasts.current.get(id.current(item));
      toasts.current.delete(id.current(item));
      if (toastId) dismiss(toastId);
      const result = commit.current(item);
      if (!(result instanceof Promise)) return result;
      return result.catch((error: unknown) => {
        toast(t("deleteFailed", { name: label.current(item) }), { kind: "error" });
        throw error;
      });
    },
  });
  const { remove: hide, undo, pause, resume } = removal;

  const remove = useCallback(
    (item: T) => {
      const key = id.current(item);
      if (toasts.current.has(key)) return;
      hide(item);
      const name = label.current(item);
      toasts.current.set(
        key,
        toast(t("deleted", { name }), {
          duration: null,
          action: {
            label: t("undo"),
            run: () => {
              toasts.current.delete(key);
              undo(item);
              announce(t("restored", { name }), { assertive: false });
            },
          },
          onPause: () => pause(item),
          onResume: () => resume(item),
          // Closed by hand or by the toast limit: the delete goes on.
          onClose: () => resume(item),
        }),
      );
    },
    [hide, undo, pause, resume, t],
  );

  return { remove, isPending: removal.isPending };
};
