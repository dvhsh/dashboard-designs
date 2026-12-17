/**
 * @file card-stack.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Card stack hover (expressive): stacked cards fan apart on hover or keyboard
 *   focus, after a small dip (anticipation), and fold back when it leaves.
 * @whererun [CLIENT]
 */

"use client";

import { motion } from "motion/react";
import { type ReactNode, useState } from "react";
import { EXPRESSIVE, RISE_OFFSET, SLIDE_OFFSET, STACK_SCALE_STEP } from "@/constants/motion";
import { usePrefersReducedMotion } from "../use-prefers-reduced-motion";

/**
 * Cards stacked on one another that fan out.
 * @param props.cards The cards, top first. Each should hold its own link or button.
 */
export const CardStack = ({ cards }: { cards: ReactNode[] }) => {
  const reduce = usePrefersReducedMotion();
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const open = hover || focus;
  const middle = (cards.length - 1) / 2;
  return (
    <ul
      data-card-stack=""
      data-open={String(open)}
      className="grid place-items-center"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocus(false);
      }}
    >
      {cards.map((card, i) => (
        <motion.li
          // biome-ignore lint/suspicious/noArrayIndexKey: the stack order is the identity
          key={i}
          className="surface-2 frame col-start-1 row-start-1"
          style={{ zIndex: cards.length - i }}
          initial={false}
          animate={
            reduce
              ? { x: 0, y: 0, rotate: 0, scale: 1 }
              : open
                ? {
                    x: (i - middle) * SLIDE_OFFSET * 3,
                    y: [RISE_OFFSET / 2, 0],
                    rotate: (i - middle) * 4,
                    scale: 1,
                  }
                : { x: 0, y: i * RISE_OFFSET, rotate: 0, scale: 1 - i * STACK_SCALE_STEP }
          }
          transition={EXPRESSIVE.spring}
        >
          {card}
        </motion.li>
      ))}
    </ul>
  );
};
