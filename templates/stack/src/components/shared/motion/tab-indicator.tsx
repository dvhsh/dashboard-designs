/**
 * @file tab-indicator.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tab indicator: the underline slides between tabs on a shared layout id, retargeting if the tab changes mid-slide. Arrow keys move between tabs.
 * @whererun [CLIENT]
 */

"use client";

import { motion } from "motion/react";
import { type KeyboardEvent, useId } from "react";
import { SPRING_SNAPPY } from "@/constants/motion";
import { Press } from "./press";

/** One tab. */
export type Tab = { id: string; label: string };

/**
 * Index of the tab an arrow key moves to, wrapping at both ends; -1 for other keys.
 * @param key The pressed key.
 * @param index Current tab index.
 * @param count Number of tabs.
 */
export const arrowTarget = (key: string, index: number, count: number): number => {
  if (key === "ArrowRight") return (index + 1) % count;
  if (key === "ArrowLeft") return (index - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return -1;
};

/**
 * A row of tabs with a sliding active underline.
 * @param props.tabs The tabs, in order.
 * @param props.value Id of the active tab.
 * @param props.onChange Called with the id of the chosen tab.
 */
export const TabIndicator = ({
  tabs,
  value,
  onChange,
}: {
  tabs: Tab[];
  value: string;
  onChange: (id: string) => void;
}) => {
  const id = useId();
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = arrowTarget(
      event.key,
      tabs.findIndex((t) => t.id === value),
      tabs.length,
    );
    const tab = tabs[next];
    if (!tab) return;
    event.preventDefault();
    onChange(tab.id);
    document.getElementById(`${id}-${tab.id}`)?.focus();
  };
  return (
    <div role="tablist" className="flex gap-1 border-b" onKeyDown={onKeyDown}>
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <Press
            key={tab.id}
            id={`${id}-${tab.id}`}
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={`relative px-3 py-2 text-sm transition-colors ${active ? "text-dominant-fg" : "text-muted-fg hover:text-dominant-fg"}`}
          >
            {tab.label}
            {active && (
              <motion.span
                layoutId={`${id}-indicator`}
                transition={SPRING_SNAPPY}
                data-indicator=""
                className="bg-accent absolute inset-x-0 -bottom-px h-px"
              />
            )}
          </Press>
        );
      })}
    </div>
  );
};
