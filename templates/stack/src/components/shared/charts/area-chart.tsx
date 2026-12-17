/**
 * @file area-chart.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Area chart: a server figure with summary and table around the lazily loaded drawing.
 * @whererun [SERVER]
 */

import { CHART_HEIGHT } from "@/constants/charts";
import type { ChartSpec } from "@/lib/charts/series";
import { ChartFigure } from "./chart-figure";
import { LazyCartesianChart } from "./lazy-cartesian-chart";

/** Props for {@link AreaChart}. */
export type AreaChartProps = ChartSpec & {
  title: string;
  description?: string;
  height?: number;
  stacked?: boolean;
};

/** Area chart of one to six series; values and dates use `format` and `xFormat`. */
export const AreaChart = ({
  title,
  description,
  height = CHART_HEIGHT,
  stacked,
  ...spec
}: AreaChartProps) => (
  <ChartFigure title={title} description={description} spec={spec} height={height}>
    <LazyCartesianChart kind="area" spec={spec} title={title} height={height} stacked={stacked} />
  </ChartFigure>
);
