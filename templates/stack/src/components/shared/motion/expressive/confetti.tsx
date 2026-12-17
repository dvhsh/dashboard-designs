/**
 * @file confetti.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Confetti burst (expressive): pieces in the chart colours fly up and out from
 *   an element, spin, and fall on an arc. For rare wins only (a plan upgraded, a first
 *   project shipped). Nothing under reduced motion.
 * @whererun [CLIENT]
 */

"use client";

import { motion } from "motion/react";
import { type ReactNode, useCallback, useState } from "react";
import { CONFETTI_COUNT, EASE_OUT, EXPRESSIVE, SLIDE_OFFSET } from "@/constants/motion";
import { usePrefersReducedMotion } from "../use-prefers-reduced-motion";

type Burst = { id: number; x: number; y: number };

/** What useConfetti returns: `burst` fires from an element; render `node` once. */
export type Confetti = { burst: (el: Element) => void; node: ReactNode };

const COLOURS = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"];

/** Fixed per-piece spread, so a burst looks the same each time and renders the same in tests. */
const PIECES = Array.from({ length: CONFETTI_COUNT }, (_, i) => {
  const angle = -Math.PI / 2 + (i / CONFETTI_COUNT - 0.5) * Math.PI * 1.2;
  const reach = SLIDE_OFFSET * (3 + (i % 4));
  return {
    i,
    x: Math.cos(angle) * reach,
    y: Math.sin(angle) * reach,
    spin: (i % 2 ? 1 : -1) * 360,
    colour: COLOURS[i % COLOURS.length],
  };
});

/** A confetti burst you can fire from any element. */
export const useConfetti = (): Confetti => {
  const reduce = usePrefersReducedMotion();
  const [bursts, setBursts] = useState<Burst[]>([]);
  const burst = useCallback(
    (el: Element) => {
      if (reduce) return;
      const box = el.getBoundingClientRect();
      const id = Date.now() + Math.random();
      setBursts((all) => [
        ...all,
        { id, x: box.left + box.width / 2, y: box.top + box.height / 2 },
      ]);
      setTimeout(
        () => setBursts((all) => all.filter((b) => b.id !== id)),
        EXPRESSIVE.duration * 2 * 1000,
      );
    },
    [reduce],
  );
  const node = (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50">
      {bursts.flatMap((b) =>
        PIECES.map((p) => (
          <motion.span
            key={`${b.id}-${p.i}`}
            data-confetti=""
            className={`${p.colour} absolute h-2 w-1 rounded-xs`}
            style={{ left: b.x, top: b.y }}
            initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
            // Up and out, then down past the start: an arc, with a spin as follow-through.
            animate={{
              x: [0, p.x, p.x * 1.2],
              y: [0, p.y, p.y + SLIDE_OFFSET * 4],
              rotate: p.spin,
              opacity: [1, 1, 0],
            }}
            transition={{ duration: EXPRESSIVE.duration * 2, ease: EASE_OUT }}
          />
        )),
      )}
    </div>
  );
  return { burst, node };
};
