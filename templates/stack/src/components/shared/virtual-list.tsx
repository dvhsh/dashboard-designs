/**
 * @file virtual-list.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A list that renders only the rows in view once it passes LAYOUT_ROW_LIMIT rows,
 *   so thousands of rows scroll like ten. Short lists render every row as usual.
 * @whererun [CLIENT]
 */

"use client";

import { LAYOUT_ROW_LIMIT } from "@/constants/motion";
import { type ListProps, WindowedList } from "./windowed-list";

/**
 * Renders `items`, windowed above LAYOUT_ROW_LIMIT (100) rows.
 * @param props.items Rows to show.
 * @param props.getKey Stable key per row.
 * @param props.renderItem Content of one row.
 * @param props.label Accessible name of the list.
 * @param props.className Classes for the scroll box.
 */
export const VirtualList = <T,>(props: ListProps<T>) => {
  if (props.items.length > LAYOUT_ROW_LIMIT) return <WindowedList {...props} />;
  return (
    <ul aria-label={props.label} className={props.className}>
      {props.items.map((item) => (
        <li key={props.getKey(item)}>{props.renderItem(item)}</li>
      ))}
    </ul>
  );
};
