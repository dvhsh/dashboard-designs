/**
 * @file organic-shimmer.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Organic shimmer (expressive): a soft, blurred accent glow drifts slowly behind
 *   its content, for a hero card or an empty state that should feel alive. Still under
 *   reduced motion.
 * @whererun [CLIENT]
 */

"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { EASE_IN_OUT, SHIMMER_DRIFT, SLIDE_OFFSET } from "@/constants/motion";
import { usePrefersReducedMotion } from "../use-prefers-reduced-motion";

/**
 * Content with a drifting glow behind it.
 * @param props.children The content.
 */
export const OrganicShimmer = ({ children }: { children: ReactNode }) => {
  const reduce = usePrefersReducedMotion();
  return (
    <div className="relative isolate overflow-hidden">
      {!reduce && (
        <motion.div
          data-shimmer-layer=""
          aria-hidden="true"
          className="bg-accent/20 absolute -inset-5 -z-10 rounded-full blur-2xl"
          animate={{
            x: [-SLIDE_OFFSET, SLIDE_OFFSET, 0, -SLIDE_OFFSET],
            y: [0, SLIDE_OFFSET, -SLIDE_OFFSET, 0],
            scale: [1, 1.1, 0.95, 1],
          }}
          transition={{
            duration: SHIMMER_DRIFT,
            ease: EASE_IN_OUT,
            repeat: Number.POSITIVE_INFINITY,
          }}
        />
      )}
      {children}
    </div>
  );
};
