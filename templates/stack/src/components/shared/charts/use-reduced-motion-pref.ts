/**
 * @file use-reduced-motion-pref.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Whether the reader asked for reduced motion, kept in step with the media query.
 * @whererun [CLIENT]
 */

"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};

/** True when `prefers-reduced-motion: reduce` matches; false on the server. */
export const useReducedMotionPref = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
