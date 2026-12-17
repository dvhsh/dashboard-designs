/**
 * @file number-pop.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Number pop-in: a changed value pops in (a slight scale up and fade) in place.
 *   For small counts such as badges; screen readers get the value only.
 * @whererun [CLIENT]
 */

"use client";

import { AnimatePresence, motion } from "motion/react";
import { DURATION, EASE_OUT, POPOVER_SCALE } from "@/constants/motion";
import { formatNumber } from "./animated-number";

/**
 * A number that pops when it changes.
 * @param props.value The number.
 * @param props.suffix Unit after the number.
 */
export const NumberPop = ({ value, suffix = "" }: { value: number; suffix?: string }) => {
  const text = formatNumber(value, 0, suffix);
  return (
    <span className="inline-grid tabular-nums">
      <span className="sr-only">{text}</span>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={text}
          aria-hidden="true"
          className="col-start-1 row-start-1"
          initial={{ opacity: 0, scale: POPOVER_SCALE }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: DURATION.fast, ease: EASE_OUT }}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};
