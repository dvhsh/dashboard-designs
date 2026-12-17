/**
 * @file sparkline.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A trend line beside a number. Decorative: the number and its label carry the meaning.
 * @whererun [CLIENT]
 */

"use client";

import dynamic from "next/dynamic";
import { SPARKLINE_HEIGHT } from "@/constants/charts";

const Drawing = dynamic(() => import("./sparkline-impl").then((m) => m.SparklineImpl), {
  ssr: false,
});

/**
 * Hidden from assistive tech and never focusable; put the value it illustrates in text.
 * @param props.data The values, oldest first.
 * @param props.height Height in px.
 */
export const Sparkline = ({
  data,
  height = SPARKLINE_HEIGHT,
}: {
  data: number[];
  height?: number;
}) => (
  <div aria-hidden="true" className="w-full" style={{ height }}>
    {data.length > 1 && <Drawing data={data} height={height} />}
  </div>
);
