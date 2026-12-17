/**
 * @file press.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Button press: a pressed control scales down on a snappy spring and springs back, interrupted mid-press if released.
 * @whererun [CLIENT]
 */

"use client";

import { type HTMLMotionProps, motion } from "motion/react";
import { PRESS_SCALE, SPRING_SNAPPY } from "@/constants/motion";

/**
 * A button that dips to `PRESS_SCALE` while pressed.
 * @param props Button props; `type` defaults to "button".
 */
export const Press = ({ type = "button", ...props }: HTMLMotionProps<"button">) => (
  <motion.button
    type={type}
    whileTap={{ scale: PRESS_SCALE }}
    transition={SPRING_SNAPPY}
    {...props}
  />
);
