/**
 * @file use-change-flash.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Change highlighting against change blindness: a value that changes while the person
 *   looks gets a short accent tint (`[data-change-flash]` in theme.css), so the change is noticed.
 * @whererun [CLIENT]
 */

"use client";

import { useEffect, useState } from "react";

/** How long the tint lasts. */
export const CHANGE_FLASH_MS = 1200;

/**
 * Props that flash an element when `value` changes. The first value, and the first one after
 * `undefined` (still loading), set the baseline and never flash.
 * @param value The value shown.
 * @returns Data attributes to spread onto the element (`data-changed` while flashing).
 */
export const useChangeFlash = (value: unknown) => {
  const [seen, setSeen] = useState(value);
  const [flash, setFlash] = useState(0);
  // Adjust state during render when the value moves (React's pattern for derived state).
  if (!Object.is(seen, value)) {
    setSeen(value);
    if (seen !== undefined) setFlash((n) => n + 1);
  }
  useEffect(() => {
    if (flash === 0) return;
    const timer = setTimeout(() => setFlash(0), CHANGE_FLASH_MS);
    return () => clearTimeout(timer);
  }, [flash]);
  return { "data-change-flash": "", "data-changed": flash > 0 ? "" : undefined };
};
