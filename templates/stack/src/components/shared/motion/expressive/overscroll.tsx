/**
 * @file overscroll.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Elastic overscroll (decorative): pulling a touch-scrolled panel past its edge stretches it a little and springs back. Touch only; browsers that already rubber-band scroll natively; off under reduced motion.
 * @whererun [CLIENT]
 */

"use client";

import { animate, motion, useMotionValue } from "motion/react";
import { type ReactNode, type TouchEvent, useRef } from "react";
import { OVERSCROLL_MAX, OVERSCROLL_RESISTANCE, SPRING_SNAPPY } from "@/constants/motion";
import { usePrefersReducedMotion } from "../use-prefers-reduced-motion";

/**
 * How far content follows a pull of `offset` px past the edge.
 * @param offset Pull distance; negative pulls up.
 */
export const rubberBand = (offset: number): number =>
  Math.sign(offset) * Math.min(Math.abs(offset) * OVERSCROLL_RESISTANCE, OVERSCROLL_MAX) || 0;

/**
 * A scroll panel with an elastic edge.
 * @param props.children The scrolling content.
 * @param props.className Classes for the panel; give it a height.
 */
export const Overscroll = ({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) => {
  const reduce = usePrefersReducedMotion();
  const y = useMotionValue(0);
  const start = useRef(0);
  if (reduce) return <div className={`overflow-y-auto ${className}`}>{children}</div>;
  const onMove = (event: TouchEvent<HTMLDivElement>) => {
    const el = event.currentTarget;
    const pull = (event.touches[0]?.clientY ?? 0) - start.current;
    const atTop = el.scrollTop <= 0 && pull > 0;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight && pull < 0;
    y.set(atTop || atBottom ? rubberBand(pull) : 0);
  };
  return (
    <div
      className={`overflow-y-auto overscroll-contain ${className}`}
      onTouchStart={(event) => {
        start.current = event.touches[0]?.clientY ?? 0;
      }}
      onTouchMove={onMove}
      onTouchEnd={() => animate(y, 0, SPRING_SNAPPY)}
    >
      <motion.div style={{ y }}>{children}</motion.div>
    </div>
  );
};
