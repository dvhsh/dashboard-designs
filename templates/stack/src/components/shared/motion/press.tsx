/**
 * @file press.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Button press: a pressed control scales down on a snappy spring and springs back, interrupted mid-press if released.
 *   With activateOn="pointerdown" it acts the moment the pointer goes down, about 100 ms before a
 *   click would; use that only for instant, reversible UI such as tabs, toggles and menus.
 * @whererun [CLIENT]
 */

"use client";

import { type HTMLMotionProps, motion } from "motion/react";
import type { MouseEvent, PointerEvent } from "react";
import { PRESS_SCALE, SPRING_SNAPPY } from "@/constants/motion";

type PressProps = HTMLMotionProps<"button"> & {
  /** "click" (default) or "pointerdown": act on the primary button going down. Keyboard still
   *  activates on Enter and Space. Keep submits and destructive actions on click. */
  activateOn?: "click" | "pointerdown";
};

/**
 * A button that dips to `PRESS_SCALE` while pressed.
 * @param props Button props; `type` defaults to "button", `activateOn` to "click".
 */
export const Press = ({
  type = "button",
  activateOn = "click",
  onClick,
  onPointerDown,
  ...props
}: PressProps) => {
  const early = activateOn === "pointerdown";
  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(event);
    if (!early || event.button !== 0 || props.disabled) return;
    onClick?.(event as unknown as MouseEvent<HTMLButtonElement>);
  };
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    // detail 0 is a keyboard or programmatic click; pointer clicks already acted on pointerdown.
    if (early && event.detail !== 0) return;
    onClick?.(event);
  };
  return (
    <motion.button
      type={type}
      whileTap={{ scale: PRESS_SCALE }}
      transition={SPRING_SNAPPY}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      {...props}
    />
  );
};
