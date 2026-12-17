/**
 * @file motion-rows.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Rows that enter, leave and reflow (sorting, filtering, undo). Above LAYOUT_ROW_LIMIT rows the layout animation is off, so long tables stay fast and still.
 * @whererun [CLIENT]
 */

"use client";

import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { LAYOUT_ROW_LIMIT, RISE_OFFSET, SPRING_LAYOUT } from "@/constants/motion";

/**
 * Whether a list of `count` rows animates layout.
 * @param count Number of rows.
 */
export const animatesLayout = (count: number): boolean => count <= LAYOUT_ROW_LIMIT;

/**
 * An animated list.
 * @param props.rows The rows, in display order.
 * @param props.getId Stable id of a row.
 * @param props.render Content of a row.
 * @param props.className Classes for the list.
 */
export const MotionRows = <T,>({
  rows,
  getId,
  render,
  className,
}: {
  rows: T[];
  getId: (row: T) => string;
  render: (row: T) => ReactNode;
  className?: string;
}) => {
  // Long lists render plain rows: no layout, entrance or exit animation.
  if (!animatesLayout(rows.length))
    return (
      <ul className={className}>
        {rows.map((row) => (
          <li key={getId(row)}>{render(row)}</li>
        ))}
      </ul>
    );
  return (
    <ul className={className}>
      <AnimatePresence initial={false}>
        {rows.map((row) => (
          <motion.li
            key={getId(row)}
            layout="position"
            initial={{ opacity: 0, y: RISE_OFFSET }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={SPRING_LAYOUT}
          >
            {render(row)}
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
};
