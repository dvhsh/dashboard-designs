/**
 * @file chart-legend.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Series legend: a toggle per series with its swatch and label. Hidden for a single series.
 * @whererun [CLIENT]
 */

"use client";

import { Press } from "@/components/shared/motion/press";
import type { ChartConfig } from "@/lib/charts/series";

/** Props for {@link ChartLegend}. */
export type ChartLegendProps = {
  config: ChartConfig;
  hidden: ReadonlySet<string>;
  onToggle: (key: string) => void;
};

/** Toggle buttons that show or hide a series in the drawing; the summary and table keep it. */
export const ChartLegend = ({ config, hidden, onToggle }: ChartLegendProps) => {
  const keys = Object.keys(config);
  if (keys.length < 2) return null;
  return (
    <ul aria-label="Series" className="flex flex-wrap gap-2 text-xs">
      {keys.map((key) => (
        <li key={key}>
          <Press
            aria-pressed={!hidden.has(key)}
            onClick={() => onToggle(key)}
            className="text-muted-fg aria-pressed:text-dominant-fg rounded-1 flex items-center gap-1 px-1"
          >
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${hidden.has(key) ? "opacity-40" : ""}`}
              style={{ background: config[key]?.color }}
            />
            {config[key]?.label}
          </Press>
        </li>
      ))}
    </ul>
  );
};
