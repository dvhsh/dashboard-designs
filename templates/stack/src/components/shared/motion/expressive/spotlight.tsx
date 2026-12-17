/**
 * @file spotlight.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Mouse spotlight (decorative): a soft accent glow follows the pointer across a surface. Fine pointers only, off under reduced motion; one hero surface per view, never tables or forms.
 * @whererun [CLIENT]
 */

"use client";

import type { PointerEvent, ReactNode } from "react";
import { useFinePointer, usePrefersReducedMotion } from "../use-prefers-reduced-motion";

/**
 * A surface with a pointer spotlight.
 * @param props.children The surface content.
 * @param props.className Classes for the surface (a Card or frame).
 */
export const Spotlight = ({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) => {
  const fine = useFinePointer();
  const reduce = usePrefersReducedMotion();
  const on = fine && !reduce;
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--spot-x", `${event.clientX - box.left}px`);
    event.currentTarget.style.setProperty("--spot-y", `${event.clientY - box.top}px`);
  };
  return (
    <div
      className={on ? `spotlight ${className}` : className}
      onPointerMove={on ? onMove : undefined}
    >
      {children}
    </div>
  );
};
