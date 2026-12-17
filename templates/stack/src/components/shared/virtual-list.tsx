/**
 * @file virtual-list.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A list that renders only the rows in view once it passes LAYOUT_ROW_LIMIT rows,
 *   so thousands of rows scroll like ten. Short lists render every row as usual.
 * @whererun [CLIENT]
 */

"use client";

import { useVirtualizer } from "@tanstack/react-virtual";
import { type ReactNode, useRef } from "react";
import { LAYOUT_ROW_LIMIT } from "@/constants/motion";
import { VIRTUAL_OVERSCAN, VIRTUAL_ROW_ESTIMATE } from "@/constants/performance";

/** Rows assumed visible before the browser measures the scroll box (and on the server). */
const INITIAL_ROWS = 20;

type Props<T> = {
  items: readonly T[];
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  /** Accessible name of the list. */
  label: string;
  /** Classes for the scroll box, e.g. its height. */
  className?: string;
};

/** The windowed list: a scroll box sized to every row, with only the visible ones mounted. */
const Windowed = <T,>({ items, getKey, renderItem, label, className = "" }: Props<T>) => {
  const scroller = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => VIRTUAL_ROW_ESTIMATE,
    overscan: VIRTUAL_OVERSCAN,
    initialRect: { width: 0, height: VIRTUAL_ROW_ESTIMATE * INITIAL_ROWS },
    getItemKey: (i) => getKey(items[i] as T),
  });
  return (
    <div ref={scroller} className={`max-h-screen overflow-y-auto ${className}`}>
      <ul aria-label={label} className="relative" style={{ height: virtualizer.getTotalSize() }}>
        {virtualizer.getVirtualItems().map((row) => (
          <li
            key={row.key}
            data-index={row.index}
            ref={virtualizer.measureElement}
            aria-setsize={items.length}
            aria-posinset={row.index + 1}
            className="absolute top-0 left-0 w-full"
            style={{ transform: `translateY(${row.start}px)` }}
          >
            {renderItem(items[row.index] as T)}
          </li>
        ))}
      </ul>
    </div>
  );
};

/**
 * Renders `items`, windowed above LAYOUT_ROW_LIMIT (100) rows.
 * @param props.items Rows to show.
 * @param props.getKey Stable key per row.
 * @param props.renderItem Content of one row.
 * @param props.label Accessible name of the list.
 * @param props.className Classes for the scroll box.
 */
export const VirtualList = <T,>(props: Props<T>) => {
  if (props.items.length > LAYOUT_ROW_LIMIT) return <Windowed {...props} />;
  return (
    <ul aria-label={props.label} className={props.className}>
      {props.items.map((item) => (
        <li key={props.getKey(item)}>{props.renderItem(item)}</li>
      ))}
    </ul>
  );
};
