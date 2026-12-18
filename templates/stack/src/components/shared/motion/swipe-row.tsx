/**
 * @file swipe-row.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Swipe actions: drag a row left to reveal its actions; it settles open or shut on release by distance and fling speed. Focusing an action opens the row, so keyboards reach it too.
 * @whererun [CLIENT]
 */

"use client";

import { animate, motion, useMotionValue } from "motion/react";
import { type FocusEvent, type ReactNode, useRef, useState } from "react";
import {
  DRAG_ELASTIC,
  SPRING_SNAPPY,
  SWIPE_ACTION_WIDTH,
  SWIPE_OPEN_VELOCITY,
} from "@/constants/motion";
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
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const to = (target: number) => {
    setOpen(target !== 0);
    animate(x, target, SPRING_SNAPPY);
  };
  // Focus moving out of the row (Tab past the actions) shuts it.
  const onBlur = (event: FocusEvent) => {
    if (!box.current?.contains(event.relatedTarget as Node | null)) to(0);
  };
  return (
    <div ref={box} data-open={open} className="concentric relative overflow-hidden">
      <div className="absolute inset-y-0 right-0 flex">
        {actions.map((action) => (
          <Press
            key={action.label}
            onFocus={() => to(-width)}
            onBlur={onBlur}
            onClick={() => {
              to(0);
              action.onAction();
            }}
            className={`w-7 px-1 text-sm leading-tight ${action.tone === "danger" ? "bg-danger text-danger-fg" : "bg-secondary text-secondary-fg"}`}
          >
            {action.label}
          </Press>
        ))}
      </div>
      <motion.div
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: -width, right: 0 }}
        dragElastic={DRAG_ELASTIC}
        style={{ x }}
        onDragEnd={(_, info) => to(settle(x.get(), info.velocity.x, width))}
        className="bg-surface-1 relative"
      >
        {children}
      </motion.div>
    </div>
  );
};
