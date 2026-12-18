/**
 * @file carousel-depth.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Carousel with depth (expressive): the active slide sits forward, its
 *   neighbours shrink and dim behind it, and slides travel on an arc with ease-in-out.
 *   Arrow keys move; only the current slide is reachable (the rest are inert).
 * @whererun [CLIENT]
 */

"use client";

import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import type { KeyboardEvent, ReactNode } from "react";
import { CAROUSEL_SIDE_SCALE, DURATION, EASE_IN_OUT, RISE_OFFSET } from "@/constants/motion";
import { usePrefersReducedMotion } from "../use-prefers-reduced-motion";

/**
 * A row of slides with the active one forward.
 * @param props.label Name of the carousel.
 * @param props.items The slides.
 * @param props.index The active slide.
 * @param props.onIndexChange Called with the slide to show.
 */
export const CarouselDepth = ({
  label,
  items,
  index,
  onIndexChange,
}: {
  label: string;
  items: ReactNode[];
  index: number;
  onIndexChange: (index: number) => void;
}) => {
  const t = useTranslations("shell");
  const reduce = usePrefersReducedMotion();
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const to = event.key === "ArrowRight" ? index + 1 : event.key === "ArrowLeft" ? index - 1 : -1;
    if (to < 0 || to >= items.length || to === index) return;
    event.preventDefault();
    onIndexChange(to);
  };
  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: the carousel takes arrow keys
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="grid place-items-center overflow-hidden py-5"
    >
      {items.map((item, i) => {
        const offset = i - index;
        return (
          <motion.div
            // biome-ignore lint/suspicious/noArrayIndexKey: slide order is the identity
            key={i}
            aria-roledescription="slide"
            aria-label={t("slide", { n: i + 1, total: items.length })}
            inert={offset !== 0}
            className="surface-2 frame col-start-1 row-start-1 w-full max-w-sm"
            style={{ zIndex: items.length - Math.abs(offset) }}
            initial={false}
            animate={{
              x: `${offset * 70}%`,
              // A lift as it passes the middle: the slide travels on an arc.
              y: reduce ? 0 : Math.abs(offset) * RISE_OFFSET,
              scale: offset === 0 ? 1 : CAROUSEL_SIDE_SCALE,
              opacity: Math.abs(offset) > 1 ? 0 : offset === 0 ? 1 : 0.5,
            }}
            transition={reduce ? { duration: 0 } : { duration: DURATION.slow, ease: EASE_IN_OUT }}
          >
            {item}
          </motion.div>
        );
      })}
    </section>
  );
};
