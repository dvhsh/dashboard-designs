/**
 * @file use-particles.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Particle feedback (decorative): a small burst of accent dots from a control, for a rare celebratory moment (first project created), never routine saves. Nothing under reduced motion.
 * @whererun [CLIENT]
 */

"use client";

import { motion } from "motion/react";
import { type ReactNode, useCallback, useState } from "react";
import { DURATION, EASE_OUT, PARTICLE_COUNT, SLIDE_OFFSET } from "@/constants/motion";
import { usePrefersReducedMotion } from "../use-prefers-reduced-motion";

type Burst = { id: number; x: number; y: number };

/** What useParticles returns. */
export type Particles = {
  /** Bursts from the centre of `el`. */
  burst: (el: Element) => void;
  /** Render once, anywhere: the layer the dots fly in. */
  node: ReactNode;
};

const angles = Array.from({ length: PARTICLE_COUNT }, (_, i) => (i / PARTICLE_COUNT) * 2 * Math.PI);

/** A particle burst you trigger from any element. */
export const useParticles = (): Particles => {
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
      setTimeout(() => setBursts((all) => all.filter((b) => b.id !== id)), DURATION.slow * 1000);
    },
    [reduce],
  );
  const node = (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50">
      {bursts.flatMap((b) =>
        angles.map((angle) => (
          <motion.span
            key={`${b.id}-${angle}`}
            data-particle=""
            className="bg-accent absolute size-1 rounded-full"
            style={{ left: b.x, top: b.y }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{
              x: Math.cos(angle) * SLIDE_OFFSET,
              y: Math.sin(angle) * SLIDE_OFFSET,
              opacity: 0,
              scale: 0,
            }}
            transition={{ duration: DURATION.slow, ease: EASE_OUT }}
          />
        )),
      )}
    </div>
  );
  return { burst, node };
};
