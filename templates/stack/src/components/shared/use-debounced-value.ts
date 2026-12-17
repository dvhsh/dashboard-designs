/**
 * @file use-debounced-value.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A value that follows its input only once the input stops changing, so search
 *   asks the server once per pause, not once per keystroke.
 * @whererun [CLIENT]
 */

"use client";

import { useEffect, useState } from "react";
import { SEARCH_DEBOUNCE_MS } from "@/constants/performance";

/**
 * `value`, delayed until it has not changed for `ms`.
 * @param value The live value, e.g. the search box text.
 * @param ms Quiet time before it settles; defaults to SEARCH_DEBOUNCE_MS (250 ms).
 */
export const useDebouncedValue = <T>(value: T, ms = SEARCH_DEBOUNCE_MS): T => {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return settled;
};
