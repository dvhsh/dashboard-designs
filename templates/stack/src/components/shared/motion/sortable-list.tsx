/**
 * @file sortable-list.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Animated sorting and drag and drop: drag a row to reorder; neighbours slide out of the way on a layout spring. Alt+ArrowUp/Down moves the focused row, and a live region says where it went.
 * @whererun [CLIENT]
 */

"use client";

import { Reorder } from "motion/react";
import { type KeyboardEvent, type ReactNode, useState } from "react";
import { DRAG_LIFT_SCALE, SPRING_LAYOUT } from "@/constants/motion";
import { announce } from "@/lib/feedback/announce";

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
  const [lifted, setLifted] = useState<string | null>(null);
  const onKeyDown = (event: KeyboardEvent<HTMLLIElement>, index: number) => {
    if (!event.altKey || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return;
    const to = index + (event.key === "ArrowUp" ? -1 : 1);
    if (to < 0 || to >= items.length) return;
    event.preventDefault();
    onReorder(move(items, index, to));
    announce(`Moved ${label(items[index] as T)} to position ${to + 1} of ${items.length}`);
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
          className={`cursor-grab active:cursor-grabbing ${lifted === getId(item) ? "surface-3 rounded-3" : ""}`}
        >
          {render(item)}
        </Reorder.Item>
      ))}
    </Reorder.Group>
  );
};
