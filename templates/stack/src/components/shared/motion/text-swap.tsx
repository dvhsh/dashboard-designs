/**
 * @file text-swap.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Text state swap: "Save" to "Saving" to "Saved". The old word leaves upward,
 *   the new one rises in, and the width follows on a layout spring, so nothing jumps. Screen
 *   readers read only the current text (a visually hidden copy).
 * @whererun [CLIENT]
 */

"use client";

import { AnimatePresence, motion } from "motion/react";
import { DURATION, EASE_OUT, exitDuration, RISE_OFFSET, SPRING_LAYOUT } from "@/constants/motion";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

/**
 * Text that animates when it changes.
 * @param props.text The current text.
 */
export const TextSwap = ({ text }: { text: string }) => {
  const rise = usePrefersReducedMotion() ? 0 : RISE_OFFSET;
  return (
    <motion.span layout transition={SPRING_LAYOUT} className="relative inline-flex overflow-hidden">
      <span className="sr-only" data-current="">
        {text}
      </span>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={text}
          aria-hidden="true"
          className="whitespace-nowrap"
          initial={{ opacity: 0, y: rise }}
          animate={{ opacity: 1, y: 0, transition: { duration: DURATION.base, ease: EASE_OUT } }}
          exit={{
            opacity: 0,
            y: -rise,
            transition: { duration: exitDuration(DURATION.base), ease: EASE_OUT },
          }}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
};
