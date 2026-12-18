/**
 * @file floating-toolbar.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Floating toolbar: bulk actions rise from the bottom edge while something is selected and sink away when the selection clears.
 * @whererun [CLIENT]
 */

"use client";

import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { SLIDE_OFFSET, SPRING_SNAPPY } from "@/constants/motion";
import { AnimatedNumber } from "./animated-number";

/**
 * A toolbar for the current selection.
 * @param props.count Number of selected items; hidden at 0.
 * @param props.children The bulk actions.
 */
export const FloatingToolbar = ({ count, children }: { count: number; children: ReactNode }) => {
  const t = useTranslations("shell");
  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div
          key="toolbar"
          role="toolbar"
          aria-label={t("selectionActions")}
          initial={{ opacity: 0, y: SLIDE_OFFSET }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: SLIDE_OFFSET }}
          transition={SPRING_SNAPPY}
          className="surface-3 above-bottom-bar fixed inset-x-0 bottom-5 z-40 mx-auto flex w-fit items-center gap-3 rounded-full py-2 pr-2 pl-4"
        >
          <span className="text-muted-fg text-sm">
            {t.rich("selected", { count, n: () => <AnimatedNumber value={count} /> })}
          </span>
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
