/**
 * @file magnetic.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Magnetic button (decorative): the child leans toward a nearby pointer and springs back when it leaves. Fine pointers only, off under reduced motion; at most one per view, never in tables or forms.
 * @whererun [CLIENT]
 */

"use client";

import { motion, useSpring } from "motion/react";
import type { PointerEvent, ReactNode } from "react";
import { MAGNET_STRENGTH, SPRING_SNAPPY } from "@/constants/motion";
import { useFinePointer, usePrefersReducedMotion } from "../use-prefers-reduced-motion";

/**
 * Makes its child magnetic.
 * @param props.children Usually one primary call to action.
 * @param props.strength Fraction of the pointer offset to follow.
 */
export const Magnetic = ({
  children,
  strength = MAGNET_STRENGTH,
}: {
  children: ReactNode;
  strength?: number;
}) => {
  const fine = useFinePointer();
  const reduce = usePrefersReducedMotion();
  const x = useSpring(0, SPRING_SNAPPY);
  const y = useSpring(0, SPRING_SNAPPY);
  const on = fine && !reduce;
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - box.left - box.width / 2) * strength);
    y.set((event.clientY - box.top - box.height / 2) * strength);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };
  return (
    <motion.div
      data-magnetic={on}
      className="inline-block"
      style={on ? { x, y } : undefined}
      onPointerMove={on ? onMove : undefined}
      onPointerLeave={on ? reset : undefined}
    >
      {children}
    </motion.div>
  );
};
