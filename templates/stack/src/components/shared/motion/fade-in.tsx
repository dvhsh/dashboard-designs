/**
 * @file fade-in.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Skeleton transition for streamed server content: wrap what a Suspense boundary reveals so it fades in where the skeleton stood. Opacity only, so nothing moves.
 * @whererun [CLIENT]
 */

"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

/**
 * Fades its children in on mount.
 * @param props.children Content that replaced a skeleton.
 * @param props.className Classes for the wrapper; match the skeleton's container.
 */
export const FadeIn = ({ children, className }: { children: ReactNode; className?: string }) => (
  <motion.div className={className} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
    {children}
  </motion.div>
);
