/**
 * @file summary.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description One sentence per series saying how it moved, for the figure caption and screen readers.
 * @whererun [SHARED]
 */

import { formatValue, formatX } from "./format";
import { type ChartSpec, titleCase } from "./series";

type Point = { x: string; v: number };

/** Formats one summary message (the `charts.summary` namespace) with its values. */
export type SummaryText = (key: string, values?: Record<string, string | number>) => string;

const sentence = (
  label: string,
  points: Point[],
  spec: ChartSpec,
  t: SummaryText,
  locale: string,
): string => {
  const fmt = (v: number) => formatValue(v, spec.format, locale);
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last) return t("empty", { label });
  if (points.length === 1) return t("one", { label, value: fmt(first.v), x: first.x });
  const span = { from: first.x, to: last.x };
  if (points.every((p) => p.v === first.v))
    return t("held", { label, value: fmt(first.v), ...span });
  const high = points.reduce((a, p) => (p.v > a.v ? p : a));
  const low = points.reduce((a, p) => (p.v < a.v ? p : a));
  const values = {
    label,
    direction: last.v >= first.v ? "up" : "down",
    ...span,
    high: fmt(high.v),
    highX: high.x,
    low: fmt(low.v),
    lowX: low.x,
  };
  return first.v === 0
    ? t("fromZero", { ...values, start: fmt(first.v), end: fmt(last.v) })
    : t("byPercent", {
        ...values,
        change: Math.round((Math.abs(last.v - first.v) / Math.abs(first.v)) * 100),
      });
};

/**
 * Summarises a chart: per series, the change from first to last value, and the high and low.
 * Missing and non-finite values are skipped.
 * @param spec The chart.
 * @param t Formats `charts.summary` messages in the page's locale.
 * @param locale The page's locale, for numbers and dates.
 */
export const summarize = (spec: ChartSpec, t: SummaryText, locale = "en"): string => {
  if (spec.data.length === 0) return t("none");
  return spec.series
    .map((key) => {
      const points = spec.data.flatMap((row) => {
        const v = row[key];
        const x = row[spec.xKey];
        return typeof v === "number" && Number.isFinite(v) && x !== null && x !== undefined
          ? [{ x: formatX(x, spec.xFormat ?? "category", locale), v }]
          : [];
      });
      return sentence(spec.labels?.[key] ?? titleCase(key), points, spec, t, locale);
    })
    .join(" ");
};
