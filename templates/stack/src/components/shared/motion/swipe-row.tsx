/**
 * @file swipe-row.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Swipe actions: drag a row left to reveal its actions; it settles open or shut on release by distance and fling speed. Focusing an action opens the row, so keyboards reach it too.
 * @whererun [CLIENT]
 */

"use client";

import { animate, motion, useMotionValue } from "motion/react";
import type { ReactNode } from "react";
import { SPRING_SNAPPY, SWIPE_ACTION_WIDTH, SWIPE_OPEN_VELOCITY } from "@/constants/motion";
import { Press } from "./press";

/** One action revealed behind a row. */
export type SwipeAction = { label: string; onAction: () => void; tone?: "danger" };

/**
 * Where a released row rests: `-width` (open) or 0 (shut).
 * @param offset Current x offset in px (negative is left).
 * @param velocity Release speed in px/s.
 * @param width Total width of the actions.
 */
export const settle = (offset: number, velocity: number, width: number): number => {
  if (velocity < -SWIPE_OPEN_VELOCITY) return -width;
  if (velocity > SWIPE_OPEN_VELOCITY) return 0;
  return offset < -width / 2 ? -width : 0;
};

/**
 * A row with actions behind it.
 * @param props.actions Revealed right to left.
 * @param props.children The row.
 */
export const SwipeRow = ({
  actions,
  children,
}: {
  actions: SwipeAction[];
  children: ReactNode;
}) => {
  const width = actions.length * SWIPE_ACTION_WIDTH;
  const x = useMotionValue(0);
  const to = (target: number) => animate(x, target, SPRING_SNAPPY);
  return (
    <div className="concentric relative overflow-hidden">
      <div
        role="group"
        aria-label="Row actions"
        className="absolute inset-y-0 right-0 flex"
        onFocus={() => to(-width)}
      >
        {actions.map((action) => (
          <Press
            key={action.label}
            onClick={() => {
              to(0);
              action.onAction();
            }}
            className={`w-7 text-sm ${action.tone === "danger" ? "bg-danger text-white" : "bg-secondary text-secondary-fg"}`}
          >
            {action.label}
          </Press>
        ))}
      </div>
      <motion.div
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: -width, right: 0 }}
        dragElastic={0.1}
        style={{ x }}
        onDragEnd={(_, info) => to(settle(x.get(), info.velocity.x, width))}
        className="bg-surface-1 relative"
      >
        {children}
      </motion.div>
    </div>
  );
};
