/**
 * @file popover-motion.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Origin-aware popover: menus, dropdowns and popovers grow from 0.95 at their
 *   trigger's edge and fade, and leave faster than they came.
 * @whererun [CLIENT]
 */

"use client";

import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { DURATION, EASE_OUT, exitDuration, POPOVER_SCALE } from "@/constants/motion";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

/** Which side of its trigger the popover opens on. */
export type PopoverSide = "top" | "bottom" | "left" | "right";

const ORIGIN: Record<PopoverSide, string> = {
  top: "bottom",
  bottom: "top",
  left: "right",
  right: "left",
};

/**
 * Animates a popover surface in and out from its trigger's edge.
 * @param props.open Whether it shows.
 * @param props.side The side of the trigger it opens on.
 * @param props.className Classes for the surface.
 * @param props.children The popover content.
 */
export const PopoverMotion = ({
  open,
  side,
  className,
  children,
}: {
  open: boolean;
  side: PopoverSide;
  className?: string;
  children: ReactNode;
}) => {
  const reduced = usePrefersReducedMotion();
  const from = reduced ? 1 : POPOVER_SCALE;
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          data-popover=""
          data-scale={String(from)}
          className={className}
          style={{ transformOrigin: ORIGIN[side] }}
          initial={{ opacity: 0, scale: from }}
          animate={{
            opacity: 1,
            scale: 1,
            transition: { duration: DURATION.base, ease: EASE_OUT },
          }}
          exit={{
            opacity: 0,
            scale: from,
            transition: { duration: exitDuration(DURATION.base), ease: EASE_OUT },
          }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
