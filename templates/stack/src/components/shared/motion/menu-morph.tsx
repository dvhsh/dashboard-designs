/**
 * @file menu-morph.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Dropdown menu morph: one surface resizes between panels (a submenu, a
 *   confirm step) while the content cross-fades, entering from the side it lives on.
 * @whererun [CLIENT]
 */

"use client";

import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useRef } from "react";
import { DURATION, EASE_OUT, exitDuration, RISE_OFFSET, SPRING_LAYOUT } from "@/constants/motion";

/**
 * Shows `panels[panel]` in one surface that morphs its size between panels.
 * @param props.panel Key of the panel showing.
 * @param props.panels Every panel, in order: a later panel enters from the right.
 * @param props.className Classes for the surface.
 */
export const MenuMorph = ({
  panel,
  panels,
  className,
}: {
  panel: string;
  panels: Record<string, ReactNode>;
  className?: string;
}) => {
  const order = Object.keys(panels);
  const last = useRef(panel);
  const direction = order.indexOf(panel) >= order.indexOf(last.current) ? 1 : -1;
  last.current = panel;
  return (
    <motion.div
      data-menu-surface=""
      layout
      transition={SPRING_LAYOUT}
      className={`overflow-hidden ${className ?? ""}`}
    >
      <AnimatePresence initial={false} mode="popLayout" custom={direction}>
        <motion.div
          key={panel}
          layout="position"
          custom={direction}
          initial={{ opacity: 0, x: direction * RISE_OFFSET }}
          animate={{ opacity: 1, x: 0, transition: { duration: DURATION.base, ease: EASE_OUT } }}
          exit={{
            opacity: 0,
            x: -direction * RISE_OFFSET,
            transition: { duration: exitDuration(DURATION.base), ease: EASE_OUT },
          }}
        >
          {panels[panel]}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
};
