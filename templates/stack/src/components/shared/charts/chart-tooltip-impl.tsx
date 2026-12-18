/**
 * @file chart-tooltip-impl.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tooltip body for recharts charts: the x value, then each series with its swatch and formatted value.
 * @whererun [CLIENT]
 */

"use client";

import { useLocale } from "next-intl";
import type { TooltipContentProps } from "recharts";
import { type ChartFormat, formatValue, formatX, type XFormat } from "@/lib/charts/format";
import type { ChartConfig } from "@/lib/charts/series";

/** Props for {@link ChartTooltipImpl}. */
export type ChartTooltipProps = Partial<TooltipContentProps<number, string>> & {
  config: ChartConfig;
  format: ChartFormat;
  xFormat: XFormat;
};

/** Shown on hover and when arrow keys move through the chart. */
export const ChartTooltipImpl = ({
  active,
  payload,
  label,
  config,
  format,
  xFormat,
}: ChartTooltipProps) => {
  const locale = useLocale();
  if (!active || !payload?.length) return null;
  return (
    <div className="surface-2 rounded-2 flex flex-col gap-1 border p-2 text-xs">
      {label !== undefined && <p className="font-medium">{formatX(label, xFormat, locale)}</p>}
      {payload.map((item) => {
        const key = String(item.dataKey);
        return (
          <p key={key} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-2 rounded-full"
              style={{ background: config[key]?.color }}
            />
            <span className="text-muted-fg">{config[key]?.label ?? key}</span>
            <span className="ms-auto tabular-nums">
              {formatValue(typeof item.value === "number" ? item.value : null, format, locale)}
            </span>
          </p>
        );
      })}
    </div>
  );
};
