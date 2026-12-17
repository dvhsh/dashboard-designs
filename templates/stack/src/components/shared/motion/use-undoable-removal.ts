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
  /** Stop the clock on `item`'s window (while its Undo toast is hovered or focused). */
  pause: (item: T) => void;
  /** Restart the clock with the time that was left. */
  resume: (item: T) => void;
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
  const timers = useRef(
    new Map<
      string,
      { item: T; timer?: ReturnType<typeof setTimeout>; start: number; left: number }
    >(),
  );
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

  const fire = useCallback(
    (id: string) => {
      const entry = timers.current.get(id);
      if (!entry) return;
      const result = commit.current(entry.item);
      if (!(result instanceof Promise)) return drop(id);
      timers.current.delete(id);
      void result
        .catch(() => {
          // A failed commit is the caller's to report (the mutation's onError); stop hiding.
        })
        .finally(() => drop(id));
    },
    [drop],
  );

  const start = useCallback(
    (id: string) => {
      const entry = timers.current.get(id);
      if (!entry || entry.timer !== undefined) return;
      entry.start = Date.now();
      entry.timer = setTimeout(() => fire(id), entry.left);
    },
    [fire],
  );

  const remove = useCallback(
    (item: T) => {
      const id = idOf.current(item);
      if (timers.current.has(id)) return;
      timers.current.set(id, { item, start: 0, left: timeoutMs });
      start(id);
      setPending((prev) => new Set(prev).add(id));
    },
    [start, timeoutMs],
  );

  const pause = useCallback((item: T) => {
    const entry = timers.current.get(idOf.current(item));
    if (!entry || entry.timer === undefined) return;
    clearTimeout(entry.timer);
    entry.timer = undefined;
    entry.left = Math.max(0, entry.left - (Date.now() - entry.start));
  }, []);

  const resume = useCallback((item: T) => start(idOf.current(item)), [start]);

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
        void Promise.resolve(commit.current(item)).catch(() => {}); // onCommit reports its own failure; nobody awaits an unmount.
      }
      live.clear();
    };
  }, []);

  return { remove, undo, pause, resume, isPending: (item: T) => pending.has(getId(item)) };
};
