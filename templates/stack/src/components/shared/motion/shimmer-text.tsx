/**
 * @file shimmer-text.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Shimmer text: a light band sweeps across short status text ("Thinking…",
 *   "Generating report") while work streams in. Plain text under reduced motion.
 * @whererun [CLIENT]
 */

"use client";

import type { ReactNode } from "react";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

/**
 * Status text with a moving sheen.
 * @param props.children The text.
 */
export const ShimmerText = ({ children }: { children: ReactNode }) => {
  const reduced = usePrefersReducedMotion();
  return <span className={reduced ? "text-muted-fg" : "shimmer-text"}>{children}</span>;
};
