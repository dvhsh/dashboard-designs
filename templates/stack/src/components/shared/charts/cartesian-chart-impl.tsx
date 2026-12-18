/**
 * @file cartesian-chart-impl.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Line, area and bar charts on recharts with chart tokens, legend, keyboard tooltip and reduced motion. Loaded lazily.
 * @whererun [CLIENT]
 */

"use client";

import { useLocale, useTranslations } from "next-intl";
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
import { SERIES_DASH } from "@/constants/charts";
import { formatValue, formatX } from "@/lib/charts/format";
import { type ChartSpec, seriesConfig } from "@/lib/charts/series";
import { ChartTooltipImpl } from "./chart-tooltip-impl";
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
  /** Series the legend has hidden. */
  hidden?: ReadonlySet<string>;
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
  hidden = new Set(),
}: CartesianChartProps) => {
  const config = seriesConfig(spec.series, spec.labels);
  const reduced = useReducedMotionPref();
  const t = useTranslations("charts");
  const locale = useLocale();
  const xFormat = spec.xFormat ?? "category";
  const sideways = kind === "bar" && horizontal;
  const Chart = CHARTS[kind];
  const tickX = (v: string | number) => formatX(v, xFormat, locale);
  const tickY = (v: number) => formatValue(v, spec.format, locale);
  const category = { dataKey: spec.xKey, tickFormatter: tickX, tick: TICK, tickLine: false };
  const value = { tickFormatter: tickY, tick: TICK, tickLine: false, axisLine: false };
  return (
    // Axis ticks are data (dates and numbers), not interface text.
    <div translate="no">
      <ResponsiveContainer width="100%" height={height}>
        <Chart
          data={spec.data}
          layout={sideways ? "vertical" : "horizontal"}
          title={t("title", { title })}
          desc={t("desc")}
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
          {spec.series.map((key, index) => {
            const color = config[key]?.color;
            const dash = SERIES_DASH[index % SERIES_DASH.length] || undefined;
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
                  strokeDasharray={dash}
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
                  strokeDasharray={dash}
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
