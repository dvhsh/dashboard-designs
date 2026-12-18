/**
 * @file table.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The chart's data as a table of formatted text, the fallback for readers who cannot see the chart.
 * @whererun [SHARED]
 */

import { formatValue, formatX } from "./format";
import { type ChartSpec, titleCase } from "./series";

/** A header row and body rows, every cell already formatted. */
export type ChartTable = { head: string[]; rows: string[][] };

/**
 * Lays out the chart's data: one row per x, one column per series.
 * @param spec The chart.
 * @param locale The page's locale, for numbers and dates.
 */
export const toTable = (spec: ChartSpec, locale = "en"): ChartTable => ({
  head: [
    spec.labels?.[spec.xKey] ?? titleCase(spec.xKey),
    ...spec.series.map((k) => spec.labels?.[k] ?? titleCase(k)),
  ],
  rows: spec.data.map((row) => {
    const x = row[spec.xKey];
    return [
      x === null || x === undefined ? "–" : formatX(x, spec.xFormat ?? "category", locale),
      ...spec.series.map((k) => {
        const v = row[k];
        return formatValue(typeof v === "number" ? v : null, spec.format, locale);
      }),
    ];
  }),
});
