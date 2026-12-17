/**
 * @file hold-to-confirm.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Hold to confirm: a destructive action fires only after the button is held for HOLD_TO_CONFIRM_MS, with a fill showing progress. Pointer or Space/Enter; letting go or leaving cancels.
 * @whererun [CLIENT]
 */

"use client";

import { animate, motion, useMotionValue } from "motion/react";
import { type ReactNode, useEffect, useRef } from "react";
import { DURATION, HOLD_TO_CONFIRM_MS } from "@/constants/motion";

/**
 * A button that confirms by holding.
 * @param props.onConfirm Runs once per completed hold.
 * @param props.children The label, e.g. "Hold to delete".
 */
export const HoldToConfirm = ({
  onConfirm,
  children,
}: {
  onConfirm: () => void;
  children: ReactNode;
}) => {
  const fill = useMotionValue(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const confirm = useRef(onConfirm);
  confirm.current = onConfirm;

  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    animate(fill, 0, { duration: DURATION.fast });
  };
  const start = () => {
    if (timer.current) return;
    animate(fill, 1, { duration: HOLD_TO_CONFIRM_MS / 1000, ease: "linear" });
    timer.current = setTimeout(() => {
      timer.current = null;
      fill.set(0);
      confirm.current();
    }, HOLD_TO_CONFIRM_MS);
  };
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const isKey = (key: string) => key === " " || key === "Enter";
  return (
    <motion.button
      type="button"
      aria-description="Press and hold to confirm"
      onPointerDown={(event) => event.button === 0 && start()}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(event) => {
        if (!isKey(event.key)) return;
        event.preventDefault();
        if (!event.repeat) start();
      }}
      onKeyUp={(event) => isKey(event.key) && cancel()}
      onBlur={cancel}
      className="concentric bg-secondary text-secondary-fg relative h-6 overflow-hidden px-4 text-sm select-none"
    >
      <motion.span
        aria-hidden="true"
        className="bg-danger/20 absolute inset-0 origin-left"
        style={{ scaleX: fill }}
      />
      <span className="relative">{children}</span>
    </motion.button>
  );
};
