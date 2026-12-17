/**
 * @file lazy-cartesian-chart.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Client boundary that loads the recharts drawing on demand, keeping it out of first-load JS.
 * @whererun [CLIENT]
 */

"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/shared/skeleton";
import type { CartesianChartProps } from "./cartesian-chart-impl";

const Drawing = dynamic(() => import("./cartesian-chart-impl").then((m) => m.CartesianChartImpl), {
  ssr: false,
  loading: () => <Skeleton className="absolute inset-0" />,
});

/** The chart drawing; a skeleton fills its reserved height until it loads. */
export const LazyCartesianChart = (props: CartesianChartProps) => (
  <div className="relative" style={{ minHeight: props.height }}>
    <Drawing {...props} />
  </div>
);
