/**
 * @file empty-state.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Empty-state transition: a list and its empty message cross-fade with a short rise, so clearing the last item or adding the first never jumps.
 * @whererun [CLIENT]
 */

"use client";

import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { RISE_OFFSET } from "@/constants/motion";

/**
 * Shows `children`, or `fallback` while `empty`.
 * @param props.empty True when there is nothing to show.
 * @param props.fallback The empty message, with its next action.
 * @param props.children The content.
 */
export const EmptyState = ({
  empty,
  fallback,
  children,
}: {
  empty: boolean;
  fallback: ReactNode;
  children: ReactNode;
}) => (
  <AnimatePresence initial={false} mode="wait">
    <motion.div
      key={empty ? "empty" : "content"}
      initial={{ opacity: 0, y: RISE_OFFSET }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
    >
      {empty ? fallback : children}
    </motion.div>
  </AnimatePresence>
);
