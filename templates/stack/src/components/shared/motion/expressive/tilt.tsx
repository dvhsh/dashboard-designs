/**
 * @file tilt.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description 3D tilt and velocity tilt (expressive): a card leans toward the pointer
 *   ("pointer"), or leans with how fast it is dragged ("velocity"), and springs back.
 *   Fine pointers only; nothing under reduced motion.
 * @whererun [CLIENT]
 */

"use client";

import { motion, useMotionValue, useSpring, useTransform, useVelocity } from "motion/react";
import type { PointerEvent, ReactNode } from "react";
import { EXPRESSIVE, SLIDE_OFFSET, TILT_MAX_DEG } from "@/constants/motion";
import { useFinePointer, usePrefersReducedMotion } from "../use-prefers-reduced-motion";

/**
 * A wrapper that tilts its content in 3D.
 * @param props.children The card.
 * @param props.mode "pointer" (lean toward the pointer, default) or "velocity" (drag it).
 */
export const Tilt = ({
  children,
  mode = "pointer",
}: {
  children: ReactNode;
  mode?: "pointer" | "velocity";
}) => {
  const fine = useFinePointer();
  const reduce = usePrefersReducedMotion();
  const on = fine && !reduce;
  // -0.5..0.5 across the card, or the drag offset.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const vx = useVelocity(px);
  const sx = useSpring(mode === "velocity" ? vx : px, EXPRESSIVE.spring);
  const sy = useSpring(py, EXPRESSIVE.spring);
  const rotateY = useTransform(sx, (v) =>
    mode === "velocity"
      ? Math.max(-TILT_MAX_DEG, Math.min(TILT_MAX_DEG, v / SLIDE_OFFSET))
      : v * TILT_MAX_DEG * 2,
  );
  const rotateX = useTransform(sy, (v) => (mode === "velocity" ? 0 : -v * TILT_MAX_DEG * 2));
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!on || mode !== "pointer") return;
    const box = event.currentTarget.getBoundingClientRect();
    px.set((event.clientX - box.left) / box.width - 0.5);
    py.set((event.clientY - box.top) / box.height - 0.5);
  };
  const reset = () => {
    px.set(0);
    py.set(0);
  };
  return (
    <motion.div
      data-tilt={String(on)}
      className="perspective-distant"
      onPointerMove={onMove}
      onPointerLeave={reset}
    >
      <motion.div
        style={on ? { rotateX, rotateY, transformStyle: "preserve-3d" } : undefined}
        drag={on && mode === "velocity" ? "x" : false}
        dragSnapToOrigin
        onDrag={(_, info) => px.set(info.offset.x)}
        onDragEnd={reset}
      >
        {children}
      </motion.div>
    </motion.div>
  );
};
