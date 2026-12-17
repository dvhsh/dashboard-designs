/**
 * @file series.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Chart rows and the series config: a label and a palette colour per series key.
 * @whererun [SHARED]
 */

import { CHART_SERIES_MAX } from "@/constants/charts";
import type { ChartFormat, XFormat } from "./format";

/** One x position: the x key and a value per series. */
export type ChartRow = Record<string, string | number | null | undefined>;

/** Label and colour per series key. */
export type ChartConfig = Record<string, { label: string; color: string }>;

/** What every chart draws, and what its summary and table read. */
export type ChartSpec = {
  data: ChartRow[];
  xKey: string;
  series: string[];
  labels?: Record<string, string>;
  format: ChartFormat;
  xFormat?: XFormat;
};

/**
 * `api_calls` reads "Api calls".
 * @param key A data key.
 */
export const titleCase = (key: string): string => {
  const words = key.replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/**
 * Assigns `--color-chart-1…6` in order and a label per key.
 * @param keys Series keys, in drawing order.
 * @param labels Display names that replace the title-cased key.
 */
export const seriesConfig = (keys: string[], labels?: Record<string, string>): ChartConfig => {
  if (keys.length > CHART_SERIES_MAX)
    throw new Error(`a chart carries at most ${CHART_SERIES_MAX} series, got ${keys.length}`);
  return Object.fromEntries(
    keys.map((key, i) => [
      key,
      { label: labels?.[key] ?? titleCase(key), color: `var(--color-chart-${i + 1})` },
    ]),
  );
};
