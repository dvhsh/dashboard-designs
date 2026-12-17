/**
 * @file sparkline-impl.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A tiny recharts line with no axes, legend or tooltip. Decorative; loaded lazily.
 * @whererun [CLIENT]
 */

"use client";

import { Line, LineChart, ResponsiveContainer } from "recharts";
import { useReducedMotionPref } from "./use-reduced-motion-pref";

/** Props for {@link SparklineImpl}. */
export type SparklineImplProps = { data: number[]; height: number };

/** The trend line, in the first chart colour. */
export const SparklineImpl = ({ data, height }: SparklineImplProps) => {
  const reduced = useReducedMotionPref();
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart
        data={data.map((v, i) => ({ i, v: Number.isFinite(v) ? v : null }))}
        accessibilityLayer={false}
      >
        <Line
          dataKey="v"
          stroke="var(--color-chart-1)"
          strokeWidth={2}
          dot={false}
          isAnimationActive={!reduced}
        />
      </LineChart>
    </ResponsiveContainer>
  );
};
