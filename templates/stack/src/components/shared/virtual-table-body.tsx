"use client";

/**
 * @file virtual-table-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Windowed tbody content: only the rows in view of a scroll box, with spacer rows keeping the full scroll height.
 * @whererun [CLIENT]
 */

import { useVirtualizer } from "@tanstack/react-virtual";
import type { ReactNode, RefObject } from "react";
import { VIRTUAL_OVERSCAN, VIRTUAL_ROW_ESTIMATE } from "@/constants/performance";

/** Rows assumed visible before the browser measures the scroll box (and on the server). */
const INITIAL_ROWS = 20;

/** Props a virtual row spreads on its `<tr>`. */
export type VirtualRowProps = {
  ref: (el: Element | null) => void;
  "data-index": number;
  "aria-rowindex": number;
};

/**
 * Renders the visible window of `count` rows. Rows are measured as they mount, so stacked rows
 * of any height scroll correctly. `aria-rowindex` counts the header row as 1.
 * @param props.count Rows in the set.
 * @param props.scrollRef The element that scrolls.
 * @param props.colSpan Columns, for the spacer rows.
 * @param props.renderRow Renders row `index` with `props` on its `<tr>`.
 */
export const VirtualTableBody = ({
  count,
  scrollRef,
  colSpan,
  renderRow,
}: {
  count: number;
  scrollRef: RefObject<HTMLElement | null>;
  colSpan: number;
  renderRow: (index: number, props: VirtualRowProps) => ReactNode;
}) => {
  const virtualizer = useVirtualizer({
    count,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => VIRTUAL_ROW_ESTIMATE,
    overscan: VIRTUAL_OVERSCAN,
    initialRect: { width: 0, height: VIRTUAL_ROW_ESTIMATE * INITIAL_ROWS },
  });
  const items = virtualizer.getVirtualItems();
  const top = items[0]?.start ?? 0;
  const bottom = virtualizer.getTotalSize() - (items.at(-1)?.end ?? 0);
  return (
    <>
      {top > 0 && (
        // biome-ignore lint/a11y/noAriaHiddenOnFocusable: an empty spacer row is never focusable.
        <tr aria-hidden="true" style={{ height: top }}>
          <td colSpan={colSpan} />
        </tr>
      )}
      {items.map((item) =>
        renderRow(item.index, {
          ref: virtualizer.measureElement,
          "data-index": item.index,
          "aria-rowindex": item.index + 2,
        }),
      )}
      {bottom > 0 && (
        // biome-ignore lint/a11y/noAriaHiddenOnFocusable: an empty spacer row is never focusable.
        <tr aria-hidden="true" style={{ height: bottom }}>
          <td colSpan={colSpan} />
        </tr>
      )}
    </>
  );
};
