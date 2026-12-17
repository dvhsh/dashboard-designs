/**
 * @file press.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Button press: a pressed control scales down on a snappy spring and springs back, interrupted mid-press if released.
 *   With activateOn="pointerdown" a mouse press acts the moment the button goes down, about 100 ms
 *   before a click would; touch, pen and keyboard keep click. Only for instant, reversible UI such
 *   as tabs, toggles and menus.
 * @whererun [CLIENT]
 */

"use client";

import { type HTMLMotionProps, motion } from "motion/react";
import { type MouseEvent, type PointerEvent, useRef } from "react";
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
  // Set when a mouse press already acted, so the click that follows it is skipped.
  const acted = useRef(false);
  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(event);
    // Mouse only: a finger landing may be the start of a scroll, so touch and pen wait for the tap.
    if (!early || event.pointerType !== "mouse" || event.button !== 0 || props.disabled) return;
    acted.current = true;
    onClick?.(event as unknown as MouseEvent<HTMLButtonElement>);
  };
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (acted.current) {
      acted.current = false;
      return;
    }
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
