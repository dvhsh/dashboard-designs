/**
 * @file use-undoable-removal.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Animated undo: removed items hide at once and commit after UNDO_TIMEOUT_MS unless undone. Pending removals commit on unmount, so leaving the page never loses one.
 * @whererun [CLIENT]
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { UNDO_TIMEOUT_MS } from "@/constants/motion";

/** What useUndoableRemoval returns. */
export type UndoableRemoval<T> = {
  /** Hide `item` now; commit it when the window closes. */
  remove: (item: T) => void;
  /** Bring `item` back if its removal has not committed. */
  undo: (item: T) => void;
  /** True while `item` is hidden and can still be undone. */
  isPending: (item: T) => boolean;
};

/**
 * Removal with an undo window.
 * @param options.getId Stable id of an item.
 * @param options.onCommit Runs once per removal that was not undone. When it returns a promise,
 *   the item stays pending (hidden) until it settles, so it never flashes back in between.
 * @param options.timeoutMs Undo window; UNDO_TIMEOUT_MS by default.
 */
export const useUndoableRemoval = <T>({
  getId,
  onCommit,
  timeoutMs = UNDO_TIMEOUT_MS,
}: {
  getId: (item: T) => string;
  onCommit: (item: T) => unknown;
  timeoutMs?: number;
}): UndoableRemoval<T> => {
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
  const timers = useRef(new Map<string, { item: T; timer: ReturnType<typeof setTimeout> }>());
  const commit = useRef(onCommit);
  commit.current = onCommit;
  // Callers usually pass getId inline; a ref keeps remove and undo stable anyway.
  const idOf = useRef(getId);
  idOf.current = getId;

  const drop = useCallback((id: string) => {
    timers.current.delete(id);
    setPending((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const remove = useCallback(
    (item: T) => {
      const id = idOf.current(item);
      if (timers.current.has(id)) return;
      const timer = setTimeout(() => {
        const result = commit.current(item);
        if (!(result instanceof Promise)) return drop(id);
        timers.current.delete(id);
        void result
          .catch(() => {
            // A failed commit is the caller's to report (the mutation's onError); stop hiding.
          })
          .finally(() => drop(id));
      }, timeoutMs);
      timers.current.set(id, { item, timer });
      setPending((prev) => new Set(prev).add(id));
    },
    [drop, timeoutMs],
  );

  const undo = useCallback(
    (item: T) => {
      const id = idOf.current(item);
      const entry = timers.current.get(id);
      if (!entry) return;
      clearTimeout(entry.timer);
      drop(id);
    },
    [drop],
  );

  useEffect(() => {
    const live = timers.current;
    return () => {
      for (const { item, timer } of live.values()) {
        clearTimeout(timer);
        commit.current(item);
      }
      live.clear();
    };
  }, []);

  return { remove, undo, isPending: (item: T) => pending.has(getId(item)) };
};
