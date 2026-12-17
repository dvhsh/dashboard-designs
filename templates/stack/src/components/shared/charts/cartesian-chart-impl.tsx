/**
 * @file cartesian-chart-impl.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Line, area and bar charts on recharts with chart tokens, legend, keyboard tooltip and reduced motion. Loaded lazily.
 * @whererun [CLIENT]
 */

"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatValue, formatX } from "@/lib/charts/format";
import { type ChartSpec, seriesConfig } from "@/lib/charts/series";
import { ChartLegend } from "./chart-legend";
import { ChartTooltipImpl } from "./chart-tooltip-impl";
import { useHiddenSeries } from "./use-hidden-series";
import { useReducedMotionPref } from "./use-reduced-motion-pref";

/** Which mark the chart draws. */
export type CartesianKind = "line" | "area" | "bar";

/** Props for {@link CartesianChartImpl}. */
export type CartesianChartProps = {
  kind: CartesianKind;
  spec: ChartSpec;
  title: string;
  height: number;
  /** Area and bar: stack the series. */
  stacked?: boolean;
  /** Bar: bars run sideways, categories down the side. */
  horizontal?: boolean;
};

const CHARTS = { line: LineChart, area: AreaChart, bar: BarChart } as const;
const TICK = { fill: "var(--color-muted-fg)", fontSize: 12 };

/**
 * The drawing. Arrow keys move the tooltip (recharts' accessibility layer); the chart's
 * accessible name points readers to the data table beside it.
 */
export const CartesianChartImpl = ({
  kind,
  spec,
  title,
  height,
  stacked = false,
  horizontal = false,
}: CartesianChartProps) => {
  const config = seriesConfig(spec.series, spec.labels);
  const { hidden, toggle } = useHiddenSeries(spec.series);
  const reduced = useReducedMotionPref();
  const xFormat = spec.xFormat ?? "category";
  const sideways = kind === "bar" && horizontal;
  const Chart = CHARTS[kind];
  const tickX = (v: string | number) => formatX(v, xFormat);
  const tickY = (v: number) => formatValue(v, spec.format);
  const category = { dataKey: spec.xKey, tickFormatter: tickX, tick: TICK, tickLine: false };
  const value = { tickFormatter: tickY, tick: TICK, tickLine: false, axisLine: false };
  return (
    <div className="flex flex-col gap-2">
      <ChartLegend config={config} hidden={hidden} onToggle={toggle} />
      <ResponsiveContainer width="100%" height={height}>
        <Chart
          data={spec.data}
          layout={sideways ? "vertical" : "horizontal"}
          title={`${title} chart`}
          desc="The numbers are in the table below."
          margin={{ top: 4, right: 4, bottom: 0, left: 0 }}
        >
          <CartesianGrid
            stroke="var(--color-border)"
            strokeDasharray="3 3"
            vertical={sideways}
            horizontal={!sideways}
          />
          {sideways ? (
            <>
              <XAxis type="number" {...value} />
              <YAxis type="category" width={96} {...category} />
            </>
          ) : (
            <>
              <XAxis {...category} minTickGap={16} />
              <YAxis width={56} {...value} />
            </>
          )}
          <Tooltip
            cursor={{ stroke: "var(--color-border)", fill: "var(--color-secondary)" }}
            content={<ChartTooltipImpl config={config} format={spec.format} xFormat={xFormat} />}
          />
          {spec.series.map((key) => {
            const color = config[key]?.color;
            const common = {
              dataKey: key,
              name: config[key]?.label,
              hide: hidden.has(key),
              isAnimationActive: !reduced,
              stackId: stacked ? "stack" : undefined,
            };
            if (kind === "line")
              return (
                <Line
                  key={key}
                  {...common}
                  type="monotone"
                  stroke={color}
                  strokeWidth={2}
                  dot={false}
                />
              );
            if (kind === "area")
              return (
                <Area
                  key={key}
                  {...common}
                  type="monotone"
                  stroke={color}
                  strokeWidth={2}
                  fill={color}
                  fillOpacity={0.15}
                />
              );
            return <Bar key={key} {...common} fill={color} radius={2} />;
          })}
        </Chart>
      </ResponsiveContainer>
    </div>
  );
};
