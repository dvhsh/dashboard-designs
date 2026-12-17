/**
 * @file progress-bar.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Determinate progress: the bar springs to each new value instead of stepping.
 * @whererun [CLIENT]
 */

"use client";

import { motion } from "motion/react";
import { SPRING_LAYOUT } from "@/constants/motion";

/**
 * `value` held within 0 and `max`.
 * @param value Raw progress.
 * @param max Upper bound.
 */
export const clampProgress = (value: number, max: number): number =>
  Math.min(Math.max(value, 0), max);

/**
 * A progress bar.
 * @param props.value Progress so far.
 * @param props.max Total; 100 by default.
 * @param props.label Accessible name.
 */
export const ProgressBar = ({
  value,
  max = 100,
  label,
}: {
  value: number;
  max?: number;
  label: string;
}) => {
  const now = clampProgress(value, max);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={now}
      className="bg-secondary h-1 overflow-hidden rounded-full"
    >
      <motion.div
        className="bg-accent h-full origin-left"
        initial={false}
        animate={{ scaleX: max > 0 ? now / max : 0 }}
        transition={SPRING_LAYOUT}
      />
    </div>
  );
};
