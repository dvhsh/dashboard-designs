/**
 * @file slide-direction.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Slide direction: panels enter from the side they come from. Forward (higher index) enters from the right, back from the left.
 * @whererun [CLIENT]
 */

"use client";

import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useState } from "react";
import { SLIDE_OFFSET } from "@/constants/motion";

/**
 * 1 moving forward, -1 moving back, 0 staying.
 * @param prev Index shown before.
 * @param next Index shown now.
 */
export const direction = (prev: number, next: number): 1 | -1 | 0 =>
  next > prev ? 1 : next < prev ? -1 : 0;

const variants = {
  enter: (dir: number) => ({ x: dir * SLIDE_OFFSET, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir * -SLIDE_OFFSET, opacity: 0 }),
};

/**
 * Shows the panel for `index`, sliding in the direction of travel.
 * @param props.index Position of the current panel (a step, a tab, a page).
 * @param props.children The current panel.
 */
export const SlideDirection = ({ index, children }: { index: number; children: ReactNode }) => {
  // Derived during render (React's pattern for "previous value"), so strict mode stays correct.
  const [[shown, dir], setShown] = useState<[number, number]>([index, 0]);
  if (shown !== index) setShown([index, direction(shown, index)]);
  return (
    <div className="grid overflow-hidden">
      <AnimatePresence initial={false} custom={dir} mode="popLayout">
        <motion.div
          key={index}
          custom={dir}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          className="col-start-1 row-start-1"
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
