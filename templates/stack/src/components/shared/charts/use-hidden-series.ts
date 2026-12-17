/**
 * @file use-hidden-series.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Which series the legend has hidden; the last visible one cannot be hidden.
 * @whererun [CLIENT]
 */

"use client";

import { useState } from "react";

/**
 * Tracks hidden series for a legend. Hiding the last visible series is refused, so a chart is
 * never blank.
 * @param keys The chart's series keys.
 */
export const useHiddenSeries = (keys: string[]) => {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const toggle = (key: string) =>
    setHidden((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else if (keys.filter((k) => !next.has(k)).length > 1) next.add(key);
      return next;
    });
  return { hidden, toggle };
};
