/**
 * @file toggle-squash.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Toggle squash: a switch whose thumb stretches along its path while it travels
 *   and settles round, on the critically damped snappy spring (no bounce).
 * @whererun [CLIENT]
 */

"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { SPRING_SNAPPY, SQUASH_STRETCH } from "@/constants/motion";
import { Press } from "./press";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

/**
 * An on/off switch.
 * @param props.checked Whether it is on.
 * @param props.onCheckedChange Called with the new value.
 * @param props.label Accessible name.
 */
export const ToggleSquash = ({
  checked,
  onCheckedChange,
  label,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
}) => {
  const reduced = usePrefersReducedMotion();
  const [moving, setMoving] = useState(false);
  return (
    <Press
      role="switch"
      aria-checked={checked}
      aria-label={label}
      activateOn="pointerdown"
      onClick={() => {
        setMoving(true);
        onCheckedChange(!checked);
      }}
      className={`flex h-4 w-7 items-center rounded-full p-1 transition-colors ${checked ? "bg-accent justify-end" : "bg-secondary justify-start"}`}
    >
      <motion.span
        layout
        aria-hidden="true"
        className="bg-surface-1 size-3 rounded-full"
        transition={SPRING_SNAPPY}
        animate={{ scaleX: moving && !reduced ? SQUASH_STRETCH : 1 }}
        onLayoutAnimationComplete={() => setMoving(false)}
      />
    </Press>
  );
};
