/**
 * @file use-return-focus.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description useReturnFocus(open): when a dialog without a trigger element closes, focus goes
 *   back to whatever was focused when it opened. cmdk's dialog has no trigger, so Radix would
 *   otherwise leave focus on the page body.
 * @whererun [CLIENT]
 */

"use client";

import { useEffect, useRef } from "react";

/**
 * Remembers the focused element when `open` turns true and refocuses it when it turns false.
 * @param open Whether the dialog is open.
 */
export const useReturnFocus = (open: boolean): void => {
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (open) {
      opener.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      return;
    }
    const target = opener.current;
    opener.current = null;
    if (!target) return;
    // After Radix finishes closing, which moves focus itself.
    const id = setTimeout(() => {
      if (target.isConnected) target.focus();
    }, 0);
    return () => clearTimeout(id);
  }, [open]);
};
