/**
 * @file morph-icon.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Icon morphing: two icons swap with a rotate and fade, so a state change (play/pause, copy/copied) reads as one control changing.
 * @whererun [CLIENT]
 */

"use client";

import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { SPRING_SNAPPY } from "@/constants/motion";

/**
 * Shows icon `a` or `b`, morphing between them.
 * @param props.state Which icon is showing.
 * @param props.a Icon for state "a".
 * @param props.b Icon for state "b".
 */
export const MorphIcon = ({ state, a, b }: { state: "a" | "b"; a: ReactNode; b: ReactNode }) => (
  <span className="inline-grid size-4 place-items-center" aria-hidden="true">
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span
        key={state}
        className="col-start-1 row-start-1"
        initial={{ opacity: 0, rotate: -90, scale: 0.5 }}
        animate={{ opacity: 1, rotate: 0, scale: 1 }}
        exit={{ opacity: 0, rotate: 90, scale: 0.5 }}
        transition={SPRING_SNAPPY}
      >
        {state === "a" ? a : b}
      </motion.span>
    </AnimatePresence>
  </span>
);
