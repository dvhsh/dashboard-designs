/**
 * @file selection-stack.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Multi-selection stacking: selected items gather into a stack of up to three cards with a count, so a bulk action shows what it will touch.
 * @whererun [CLIENT]
 */

"use client";

import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { SPRING_LAYOUT } from "@/constants/motion";
import { AnimatedNumber } from "./animated-number";

/** Cards shown in the stack; the count covers the rest. */
const VISIBLE = 3;

/**
 * A stack of the selected items.
 * @param props.items The selected items, most recent last.
 * @param props.getId Stable id of an item.
 * @param props.render Card content of an item.
 */
export const SelectionStack = <T,>({
  items,
  getId,
  render,
}: {
  items: T[];
  getId: (item: T) => string;
  render: (item: T) => ReactNode;
}) => {
  const t = useTranslations("shell");
  const top = items.slice(-VISIBLE).reverse();
  return (
    <div className="relative grid">
      <AnimatePresence initial={false}>
        {top.map((item, depth) => (
          <motion.div
            key={getId(item)}
            className="surface-2 frame col-start-1 row-start-1"
            style={{ zIndex: VISIBLE - depth }}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1 - depth * 0.2, y: depth * 4, scale: 1 - depth * 0.04 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={SPRING_LAYOUT}
            aria-hidden={depth > 0}
          >
            {render(item)}
          </motion.div>
        ))}
      </AnimatePresence>
      {items.length > 0 && (
        <span className="bg-accent text-accent-fg absolute -top-2 -right-2 z-10 rounded-full px-2 text-xs">
          {t.rich("selected", {
            count: items.length,
            n: () => <AnimatedNumber value={items.length} />,
          })}
        </span>
      )}
    </div>
  );
};
