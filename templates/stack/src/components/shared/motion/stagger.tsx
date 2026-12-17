/**
 * @file stagger.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Staggered entrance: blocks rise in one after another, STAGGER_STEP apart; past STAGGER_MAX_STEPS they enter together so a long page never waits on its tail.
 * @whererun [CLIENT]
 */

"use client";

import { motion } from "motion/react";
import { Children, type ReactNode } from "react";
import { EASED, RISE_OFFSET, stagger } from "@/constants/motion";

/**
 * Enters each child in turn.
 * @param props.children The blocks.
 * @param props.className Classes for the wrapper (a grid or flex layout).
 */
export const Stagger = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={className}>
    {Children.toArray(children).map((child, index) => (
      <motion.div
        key={(child as { key?: string }).key ?? index}
        initial={{ opacity: 0, y: RISE_OFFSET }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...EASED, delay: stagger(index) }}
      >
        {child}
      </motion.div>
    ))}
  </div>
);
