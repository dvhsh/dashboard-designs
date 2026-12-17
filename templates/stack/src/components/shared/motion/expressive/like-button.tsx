/**
 * @file like-button.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Like button with a liquid heart (expressive): liking fills the heart from the
 *   bottom like a liquid, then the heart squashes and springs past full size (anticipation,
 *   overshoot, follow-through). A toggle button; reduced motion just fills.
 * @whererun [CLIENT]
 */

"use client";

import { motion, useAnimate } from "motion/react";
import { useEffect, useId, useRef } from "react";
import { DURATION, EASE_OUT, EXPRESSIVE, PRESS_SCALE } from "@/constants/motion";
import { Press } from "../press";
import { usePrefersReducedMotion } from "../use-prefers-reduced-motion";

const HEART =
  "M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3.3 5 6.8 5c2.1 0 3.6 1.2 5.2 3 1.6-1.8 3.1-3 5.2-3 3.5 0 5.6 3.6 4.3 6.8C19.5 16.4 12 21 12 21z";

/**
 * A heart toggle.
 * @param props.liked Whether it is on.
 * @param props.onLikedChange Called with the new value.
 * @param props.label Accessible name, e.g. "Like".
 */
export const LikeButton = ({
  liked,
  onLikedChange,
  label,
}: {
  liked: boolean;
  onLikedChange: (liked: boolean) => void;
  label: string;
}) => {
  const reduce = usePrefersReducedMotion();
  const [scope, animate] = useAnimate();
  const first = useRef(true);
  const clip = useId();
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!liked || reduce || !scope.current) return;
    // Squash down, then spring past full size and settle.
    animate(
      scope.current,
      { scale: [1, PRESS_SCALE, EXPRESSIVE.overshoot, 1] },
      { duration: EXPRESSIVE.duration, ease: EASE_OUT, times: [0, 0.2, 0.55, 1] },
    );
  }, [liked, reduce, animate, scope]);
  return (
    <Press
      aria-pressed={liked}
      aria-label={label}
      onClick={() => onLikedChange(!liked)}
      className="concentric text-danger grid size-6 place-items-center"
    >
      <svg ref={scope} viewBox="0 0 24 24" className="size-5" aria-hidden="true">
        <defs>
          <clipPath id={clip}>
            <path d={HEART} />
          </clipPath>
        </defs>
        <path d={HEART} fill="none" stroke="currentColor" strokeWidth={2} />
        <g clipPath={`url(#${clip})`}>
          <motion.rect
            x={0}
            width={24}
            height={24}
            fill="currentColor"
            initial={false}
            animate={{ y: liked ? 0 : 24 }}
            transition={reduce ? { duration: 0 } : { duration: DURATION.slow, ease: EASE_OUT }}
          />
        </g>
      </svg>
    </Press>
  );
};
