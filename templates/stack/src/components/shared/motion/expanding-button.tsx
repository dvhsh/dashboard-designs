/**
 * @file expanding-button.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Expanding button: an icon button that widens to show its label on hover or focus, on a layout spring.
 * @whererun [CLIENT]
 */

"use client";

import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useState } from "react";
import { PRESS_SCALE, SPRING_LAYOUT } from "@/constants/motion";

/**
 * Icon button that reveals its label when hovered or focused. The label is always its name.
 * @param props.icon The icon.
 * @param props.label Accessible name, shown when expanded.
 * @param props.onClick Click handler.
 */
export const ExpandingButton = ({
  icon,
  label,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) => {
  const [open, setOpen] = useState(false);
  return (
    <motion.button
      layout
      type="button"
      aria-label={label}
      onClick={onClick}
      onHoverStart={() => setOpen(true)}
      onHoverEnd={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      whileTap={{ scale: PRESS_SCALE }}
      transition={SPRING_LAYOUT}
      className="bg-secondary text-secondary-fg flex h-6 items-center gap-2 overflow-hidden rounded-full px-3 text-sm"
    >
      {icon}
      <AnimatePresence initial={false}>
        {open && (
          <motion.span
            key="label"
            aria-hidden="true"
            className="whitespace-nowrap"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
};
