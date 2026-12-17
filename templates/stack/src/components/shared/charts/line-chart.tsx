/**
 * @file line-chart.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Line chart: a server figure with summary and table around the lazily loaded drawing.
 * @whererun [SERVER]
 */

import { CHART_HEIGHT } from "@/constants/charts";
import type { ChartSpec } from "@/lib/charts/series";
import { ChartFigure } from "./chart-figure";
import { LazyCartesianChart } from "./lazy-cartesian-chart";

/** Props for {@link LineChart}. */
export type LineChartProps = ChartSpec & {
  title: string;
  description?: string;
  height?: number;
};

/** Line chart of one to six series; values and dates use `format` and `xFormat`. */
export const LineChart = ({
  title,
  description,
  height = CHART_HEIGHT,
  ...spec
}: LineChartProps) => (
  <ChartFigure title={title} description={description} spec={spec} height={height}>
    <LazyCartesianChart kind="line" spec={spec} title={title} height={height} />
  </ChartFigure>
);
