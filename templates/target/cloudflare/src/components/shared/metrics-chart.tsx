/**
 * @file metrics-chart.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A small server-rendered SVG line chart for one metrics series. No chart library.
 * @whererun [SERVER]
 */

import { Card } from "@/components/shared/card";
import type { Point } from "@/lib/analytics/query";

const WIDTH = 480;
const HEIGHT = 120;
const PAD = 4;

/** Props for {@link MetricsChart}. */
export type MetricsChartProps = {
  title: string;
  points: Point[];
  /** Formats the latest value shown beside the title. */
  format: (value: number) => string;
};

/** One series as a line, with its latest value. Empty series say so instead of drawing. */
export const MetricsChart = ({ title, points, format }: MetricsChartProps) => {
  const values = points.map((p) => (Number.isFinite(p.value) ? p.value : 0));
  const max = Math.max(...values, 0) || 1;
  const step = values.length > 1 ? (WIDTH - PAD * 2) / (values.length - 1) : 0;
  const line = values
    .map((v, i) => `${PAD + i * step},${HEIGHT - PAD - (v / max) * (HEIGHT - PAD * 2)}`)
    .join(" ");
  const latest = values.at(-1);
  return (
    <Card>
      <figure className="flex flex-col gap-2">
        <figcaption className="flex items-baseline justify-between text-sm">
          <span className="font-medium">{title}</span>
          <span className="text-muted-fg tabular-nums">
            {latest === undefined ? "No data" : format(latest)}
          </span>
        </figcaption>
        {values.length > 1 ? (
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="text-accent h-7 w-full"
            role="img"
            aria-label={title}
          >
            <polyline points={line} fill="none" stroke="currentColor" strokeWidth={2} />
          </svg>
        ) : null}
      </figure>
    </Card>
  );
};
