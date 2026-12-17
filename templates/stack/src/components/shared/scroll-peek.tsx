/**
 * @file scroll-peek.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Law of closure: a horizontal row whose next item is cut off at the edge, so
 *   the eye completes it and knows to scroll. Only an edge with more content fades. The mask
 *   clips anything outside the box, so the focus ring is drawn inset.
 * @whererun [CLIENT]
 */

"use client";

import { Children, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/components/shared/motion/use-prefers-reduced-motion";

const FADE_START = "[mask-image:linear-gradient(to_right,transparent,black_2rem)]";
const FADE_END = "[mask-image:linear-gradient(to_left,transparent,black_2rem)]";
const FADE_BOTH =
  "[mask-image:linear-gradient(to_right,transparent,black_2rem,black_calc(100%-2rem),transparent)]";

/**
 * A scroll-snapping row that peeks its next item.
 * @param props.label Accessible name of the row.
 * @param props.children One element per item.
 */
export const ScrollPeek = ({ label, children }: { label: string; children: ReactNode }) => {
  const ref = useRef<HTMLElement>(null);
  const reduce = usePrefersReducedMotion();
  const [fade, setFade] = useState({ start: false, end: false });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setFade({ start: el.scrollLeft > 1, end: max - el.scrollLeft > 1 });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(el);
    return () => {
      el.removeEventListener("scroll", measure);
      observer?.disconnect();
    };
  }, [measure]);

  const mask =
    fade.start && fade.end ? FADE_BOTH : fade.start ? FADE_START : fade.end ? FADE_END : "";

  return (
    <section
      ref={ref}
      aria-label={label}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must take focus to scroll by keyboard
      tabIndex={0}
      data-fade-start={fade.start}
      data-fade-end={fade.end}
      className={`focus-visible:ring-accent flex snap-x snap-mandatory gap-4 overflow-x-auto focus-visible:ring-2 focus-visible:ring-inset ${reduce ? "" : "scroll-smooth"} ${mask}`}
    >
      {Children.map(children, (child) => (
        <div className="shrink-0 basis-5/6 snap-start md:basis-2/5">{child}</div>
      ))}
    </section>
  );
};
