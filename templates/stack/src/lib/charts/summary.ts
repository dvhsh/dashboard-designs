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

const sentence = (label: string, points: Point[], spec: ChartSpec): string => {
  const fmt = (v: number) => formatValue(v, spec.format);
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last) return `${label} has no data.`;
  if (points.length === 1) return `${label} was ${fmt(first.v)} on ${first.x}.`;
  const span = `from ${first.x} to ${last.x}`;
  if (points.every((p) => p.v === first.v)) return `${label} held at ${fmt(first.v)} ${span}.`;
  const high = points.reduce((a, p) => (p.v > a.v ? p : a));
  const low = points.reduce((a, p) => (p.v < a.v ? p : a));
  const verb = last.v >= first.v ? "rose" : "fell";
  const change =
    first.v === 0
      ? `${verb} from ${fmt(first.v)} to ${fmt(last.v)}`
      : `${verb} ${Math.round((Math.abs(last.v - first.v) / Math.abs(first.v)) * 100)}%`;
  return `${label} ${change} ${span}; high ${fmt(high.v)} on ${high.x}, low ${fmt(low.v)} on ${low.x}.`;
};

/**
 * Summarises a chart: per series, the change from first to last value, and the high and low.
 * Missing and non-finite values are skipped.
 * @param spec The chart.
 */
export const summarize = (spec: ChartSpec): string => {
  if (spec.data.length === 0) return "No data";
  return spec.series
    .map((key) => {
      const points = spec.data.flatMap((row) => {
        const v = row[key];
        const x = row[spec.xKey];
        return typeof v === "number" && Number.isFinite(v) && x !== null && x !== undefined
          ? [{ x: formatX(x, spec.xFormat ?? "category"), v }]
          : [];
      });
      return sentence(spec.labels?.[key] ?? titleCase(key), points, spec);
    })
    .join(" ");
};
