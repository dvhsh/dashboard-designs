/**
 * @file bar-chart.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Bar chart: a server figure with summary and table around the lazily loaded drawing.
 * @whererun [SERVER]
 */

import { CHART_HEIGHT } from "@/constants/charts";
import type { ChartSpec } from "@/lib/charts/series";
import { ChartFigure } from "./chart-figure";
import { LazyCartesianChart } from "./lazy-cartesian-chart";

/** Props for {@link BarChart}. */
export type BarChartProps = ChartSpec & {
  title: string;
  description?: string;
  height?: number;
  stacked?: boolean;
  horizontal?: boolean;
};

/** Bar chart of one to six series; values and dates use `format` and `xFormat`. */
export const BarChart = ({
  title,
  description,
  height = CHART_HEIGHT,
  stacked,
  horizontal,
  ...spec
}: BarChartProps) => (
  <ChartFigure title={title} description={description} spec={spec} height={height}>
    <LazyCartesianChart
      kind="bar"
      spec={spec}
      title={title}
      height={height}
      stacked={stacked}
      horizontal={horizontal}
    />
  </ChartFigure>
);
