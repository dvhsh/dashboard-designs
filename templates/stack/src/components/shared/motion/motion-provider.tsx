/**
 * @file motion-provider.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Wraps the app so every motion component follows the user's reduced-motion setting
 *   and defaults to the token duration and curve.
 * @whererun [CLIENT]
 */

"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { EASED } from "@/constants/motion";

/**
 * Motion defaults for the whole tree. Render once, in the root layout.
 * @param props.children The app.
 */
export const MotionProvider = ({ children }: { children: ReactNode }) => (
  <MotionConfig reducedMotion="user" transition={EASED}>
    {children}
  </MotionConfig>
);
