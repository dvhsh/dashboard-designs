/**
 * @file search-expand.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Search expand: a search icon button grows into a field. Opening focuses the
 *   field; Escape, or leaving it empty, shuts it and returns focus to the button.
 * @whererun [CLIENT]
 */

"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { DURATION, EASE_OUT, exitDuration, SPRING_LAYOUT } from "@/constants/motion";
import { Press } from "./press";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

/**
 * An icon button that expands into a search field.
 * @param props.label Accessible name of the button and the field.
 * @param props.value The query.
 * @param props.onChange Called with each new query.
 * @param props.onClose Called when the field shuts.
 */
export const SearchExpand = ({
  label,
  value,
  onChange,
  onClose,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onClose?: () => void;
}) => {
  const [open, setOpen] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) field.current?.focus();
  }, [open]);

  // Escape moves focus to the button, which blurs the field: close once, not twice.
  const shutting = useRef(false);
  /** Escape hands focus back to the button; tabbing away leaves it where the user sent it. */
  const shut = (refocus: boolean) => {
    if (shutting.current) return;
    shutting.current = true;
    setOpen(false);
    onClose?.();
    if (refocus) button.current?.focus();
  };
  const reduce = usePrefersReducedMotion();
  const grow = reduce ? 1 : 0.6;

  return (
    <motion.div layout transition={SPRING_LAYOUT} className="flex items-center gap-2">
      <Press
        ref={button}
        aria-label={label}
        aria-expanded={open}
        onClick={() => {
          shutting.current = false;
          setOpen(true);
        }}
        className="concentric grid size-6 place-items-center"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-4"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      </Press>
      <AnimatePresence initial={false}>
        {open && (
          <motion.input
            ref={field}
            key="field"
            type="search"
            aria-label={label}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") shut(true);
            }}
            onBlur={() => {
              if (!value) shut(false);
            }}
            className="input"
            initial={{ opacity: 0, scaleX: grow }}
            animate={{
              opacity: 1,
              scaleX: 1,
              transition: { duration: DURATION.base, ease: EASE_OUT },
            }}
            exit={{
              opacity: 0,
              scaleX: grow,
              transition: { duration: exitDuration(DURATION.base), ease: EASE_OUT },
            }}
            style={{ transformOrigin: "left" }}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
};
