/**
 * @file check-draw.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Checkmark draw: a tick whose stroke draws itself. Used for success states and
 *   by CheckboxCheck. Drawn at once under reduced motion.
 * @whererun [CLIENT]
 */

"use client";

import { motion } from "motion/react";
import { CHECK_DRAW, EASE_OUT } from "@/constants/motion";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

/**
 * A tick that draws in when `drawn` turns true and undraws when it turns false.
 * @param props.drawn Whether the tick shows.
 * @param props.className Classes for the svg (size, colour).
 */
export const CheckDraw = ({
  drawn,
  className = "size-4",
}: {
  drawn: boolean;
  className?: string;
}) => {
  const reduced = usePrefersReducedMotion();
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none">
      <motion.path
        d="M5 12.5l4.5 4.5L19 7.5"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        data-drawn={reduced ? "instant" : "animated"}
        initial={false}
        animate={{ pathLength: drawn ? 1 : 0, opacity: drawn ? 1 : 0 }}
        transition={reduced ? { duration: 0 } : { duration: CHECK_DRAW, ease: EASE_OUT }}
      />
    </svg>
  );
};
