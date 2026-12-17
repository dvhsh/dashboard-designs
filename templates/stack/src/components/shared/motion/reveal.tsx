/**
 * @file reveal.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Skeleton transition for client-loaded data: the skeleton and the content share one grid cell, so the content fades in over the skeleton with no shift.
 * @whererun [CLIENT]
 */

"use client";

import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";

/**
 * Shows `skeleton` until `ready`, then cross-fades to `children`.
 * @param props.ready True once the data has arrived.
 * @param props.skeleton A *Skeleton with the content's exact shape.
 * @param props.children The content.
 */
export const Reveal = ({
  ready,
  skeleton,
  children,
}: {
  ready: boolean;
  skeleton: ReactNode;
  children: ReactNode;
}) => (
  <div className="grid" aria-busy={!ready}>
    <AnimatePresence initial={false}>
      {!ready && (
        <motion.div key="skeleton" className="col-start-1 row-start-1" exit={{ opacity: 0 }}>
          {skeleton}
        </motion.div>
      )}
    </AnimatePresence>
    {ready && (
      <motion.div
        className="col-start-1 row-start-1"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        {children}
      </motion.div>
    )}
  </div>
);
