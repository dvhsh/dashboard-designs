/**
 * @file expanding-card.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Expanding card: a card grows to show its detail on a layout spring; content around it reflows instead of jumping.
 * @whererun [CLIENT]
 */

"use client";

import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useId, useState } from "react";
import { SPRING_LAYOUT } from "@/constants/motion";

/**
 * A level-1 card whose summary toggles its detail.
 * @param props.summary Always visible; the toggle.
 * @param props.children The detail.
 * @param props.defaultOpen Start expanded.
 */
export const ExpandingCard = ({
  summary,
  children,
  defaultOpen = false,
}: {
  summary: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <motion.div layout transition={SPRING_LAYOUT} className="surface-1 frame flex flex-col gap-3">
      <motion.button
        layout="position"
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="concentric text-left"
      >
        {summary}
      </motion.button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="detail"
            id={id}
            layout="position"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
