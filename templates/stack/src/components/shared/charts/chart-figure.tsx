/**
 * @file chart-figure.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A chart as a figure: title, a summary sentence, the drawing, and its data table behind Show data.
 * @whererun [SERVER]
 */

import type { ReactNode } from "react";
import { EmptyMessage } from "@/components/shared/empty-message";
import { type ChartSpec, seriesConfig } from "@/lib/charts/series";
import { summarize } from "@/lib/charts/summary";
import { toTable } from "@/lib/charts/table";
import { ChartTable } from "./chart-table";

/** Props for {@link ChartFigure}. */
export type ChartFigureProps = {
  title: string;
  description?: string;
  spec: ChartSpec;
  height: number;
  /** The drawing; not rendered when there is no data. */
  children: ReactNode;
};

/**
 * Renders on the server, so the summary and the numbers reach every reader before any chart
 * code loads. Empty data shows a message in the same height.
 */
export const ChartFigure = ({ title, description, spec, height, children }: ChartFigureProps) => {
  // Throws past CHART_SERIES_MAX here, on the server, not later in the lazy drawing.
  seriesConfig(spec.series, spec.labels);
  const empty = spec.data.length === 0;
  return (
    <figure className="flex min-w-0 flex-col gap-3">
      <figcaption className="flex flex-col gap-1">
        <span className="font-medium">{title}</span>
        {description && <span className="text-muted-fg text-sm">{description}</span>}
        {!empty && <span className="text-muted-fg text-xs">{summarize(spec)}</span>}
      </figcaption>
      {empty ? (
        <div className="flex items-center justify-center" style={{ height }}>
          <EmptyMessage title="No data yet" />
        </div>
      ) : (
        <>
          {children}
          <details className="text-sm">
            <summary className="text-muted-fg w-fit cursor-pointer">Show data</summary>
            <ChartTable title={title} table={toTable(spec)} />
          </details>
        </>
      )}
    </figure>
  );
};
