/**
 * @file lazy-cartesian-chart.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Client boundary: the legend renders at once, the recharts drawing loads on demand, out of first-load JS.
 * @whererun [CLIENT]
 */

"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/shared/skeleton";
import { seriesConfig } from "@/lib/charts/series";
import type { CartesianChartProps } from "./cartesian-chart-impl";
import { ChartLegend } from "./chart-legend";
import { useHiddenSeries } from "./use-hidden-series";

const Drawing = dynamic(() => import("./cartesian-chart-impl").then((m) => m.CartesianChartImpl), {
  ssr: false,
  loading: () => <Skeleton className="absolute inset-0" />,
});

/** The legend, then the drawing in its reserved height; a skeleton fills it until it loads. */
export const LazyCartesianChart = (props: Omit<CartesianChartProps, "hidden">) => {
  const { hidden, toggle } = useHiddenSeries(props.spec.series);
  return (
    <div className="flex flex-col gap-2">
      <ChartLegend
        config={seriesConfig(props.spec.series, props.spec.labels)}
        hidden={hidden}
        onToggle={toggle}
      />
      <div className="relative" style={{ height: props.height }}>
        <Drawing {...props} hidden={hidden} />
      </div>
    </div>
  );
};
