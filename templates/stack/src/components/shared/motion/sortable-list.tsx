/**
 * @file sortable-list.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Animated sorting and drag and drop: drag a row to reorder; neighbours slide out of the way on a layout spring. Move up and Move down buttons do the same with one click or tap (WCAG 2.5.7), Alt+ArrowUp/Down moves the focused row, and a live region says where it went.
 * @whererun [CLIENT]
 */

"use client";

import { Reorder } from "motion/react";
import { useTranslations } from "next-intl";
import { type KeyboardEvent, type ReactNode, useState } from "react";
import { DRAG_LIFT_SCALE, SPRING_LAYOUT } from "@/constants/motion";
import { announce } from "@/lib/feedback/announce";
import { Press } from "./press";

/**
 * `items` with the item at `from` moved to `to`; out-of-range moves return a copy unchanged.
 * @param items The list.
 * @param from Index to move.
 * @param to Destination index.
 */
export const move = <T,>(items: readonly T[], from: number, to: number): T[] => {
  const next = [...items];
  if (to < 0 || to >= items.length || from === to) return next;
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item as T);
  return next;
};

/**
 * A reorderable list.
 * @param props.items Items in order.
 * @param props.getId Stable id of an item.
 * @param props.label Name of an item, for the move announcement.
 * @param props.onReorder Called with the new order.
 * @param props.render Content of an item.
 */
export const SortableList = <T,>({
  items,
  getId,
  label,
  onReorder,
  render,
}: {
  items: T[];
  getId: (item: T) => string;
  label: (item: T) => string;
  onReorder: (items: T[]) => void;
  render: (item: T) => ReactNode;
}) => {
  const t = useTranslations("shell");
  const [lifted, setLifted] = useState<string | null>(null);
  /** Moves the row at `index` by `by` places and says where it went. */
  const shift = (index: number, by: -1 | 1) => {
    const to = index + by;
    if (to < 0 || to >= items.length) return false;
    onReorder(move(items, index, to));
    announce(t("moved", { item: label(items[index] as T), position: to + 1, total: items.length }));
    return true;
  };
  const onKeyDown = (event: KeyboardEvent<HTMLLIElement>, index: number) => {
    if (event.target !== event.currentTarget) return;
    if (!event.altKey || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return;
    if (shift(index, event.key === "ArrowUp" ? -1 : 1)) event.preventDefault();
  };
  return (
    <Reorder.Group axis="y" values={items} onReorder={onReorder} className="flex flex-col gap-2">
      {items.map((item, index) => (
        <Reorder.Item
          key={getId(item)}
          value={item}
          transition={SPRING_LAYOUT}
          tabIndex={0}
          aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
          onKeyDown={(event: KeyboardEvent<HTMLLIElement>) => onKeyDown(event, index)}
          whileDrag={{ scale: DRAG_LIFT_SCALE, zIndex: 1 }}
          onDragStart={() => setLifted(getId(item))}
          onDragEnd={() => setLifted(null)}
          className={`group flex cursor-grab items-center gap-2 active:cursor-grabbing ${lifted === getId(item) ? "surface-3 rounded-3" : ""}`}
        >
          <div className="min-w-0 flex-1">{render(item)}</div>
          <div className="flex gap-1 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
            <Press
              type="button"
              aria-label={t("moveUp", { item: label(item) })}
              disabled={index === 0}
              onClick={() => shift(index, -1)}
              className="rounded-2 min-h-5 min-w-5 border px-2 py-1 text-sm disabled:opacity-40 pointer-coarse:min-h-6 pointer-coarse:min-w-6"
            >
              ↑
            </Press>
            <Press
              type="button"
              aria-label={t("moveDown", { item: label(item) })}
              disabled={index === items.length - 1}
              onClick={() => shift(index, 1)}
              className="rounded-2 min-h-5 min-w-5 border px-2 py-1 text-sm disabled:opacity-40 pointer-coarse:min-h-6 pointer-coarse:min-w-6"
            >
              ↓
            </Press>
          </div>
        </Reorder.Item>
      ))}
    </Reorder.Group>
  );
};
