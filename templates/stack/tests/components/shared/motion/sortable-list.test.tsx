/**
 * @file sortable-list.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sortable list: moves clamp at the ends; Alt+Arrow keys reorder the focused item.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { move, SortableList } from "@/components/shared/motion/sortable-list";
import { act, render, stubMedia } from "../../../_helpers/render";

describe("SortableList", () => {
  test("move clamps at the ends", () => {
    expect(move(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
    expect(move(["a", "b", "c"], 0, -1)).toEqual(["a", "b", "c"]);
  });

  test("Alt+ArrowDown reorders", () => {
    stubMedia();
    const onReorder = vi.fn();
    const { container, unmount } = render(
      <SortableList
        items={["a", "b", "c"]}
        getId={(s) => s}
        label={(s) => s}
        onReorder={onReorder}
        render={(s) => s}
      />,
    );
    const first = container.querySelector("li") as HTMLElement;
    act(() => {
      first.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowDown", altKey: true, bubbles: true }),
      );
    });
    expect(onReorder).toHaveBeenCalledWith(["b", "a", "c"]);
    unmount();
  });
});
