/**
 * @file use-prefers-reduced-motion.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Live `prefers-reduced-motion` and `(pointer: fine)` media queries for motion
 *   components that do more than MotionConfig covers (counters, pointer effects).
 * @whererun [CLIENT]
 */

"use client";

import { useSyncExternalStore } from "react";

/**
 * Subscribes to a media query; false on the server and where matchMedia is missing.
 * @param query The media query.
 */
export const useMedia = (query: string): boolean =>
  useSyncExternalStore(
    (notify) => {
      const list = window.matchMedia?.(query);
      list?.addEventListener("change", notify);
      return () => list?.removeEventListener("change", notify);
    },
    () => window.matchMedia?.(query).matches ?? false,
    () => false,
  );

/** True when the user asked for reduced motion. */
export const usePrefersReducedMotion = (): boolean => useMedia("(prefers-reduced-motion: reduce)");

/** True for a precise pointer (mouse, trackpad): pointer effects make sense. */
export const useFinePointer = (): boolean => useMedia("(pointer: fine)");
