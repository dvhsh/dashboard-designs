/**
 * @file sortable-list.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sortable list: moves clamp at the ends; Alt+Arrow keys reorder the focused item.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { move, SortableList } from "@/components/shared/motion/sortable-list";
import { announce } from "@/lib/feedback/announce";
import { act, render, stubMedia } from "../../../_helpers/render";

vi.mock("@/lib/feedback/announce", () => ({ announce: vi.fn() }));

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

  test("Move down moves a row with one click and says where it went (WCAG 2.5.7)", () => {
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
    const down = container.querySelector('[aria-label="Move a down"]') as HTMLButtonElement;
    act(() => down.click());
    expect(onReorder).toHaveBeenCalledWith(["b", "a", "c"]);
    expect(announce).toHaveBeenCalledWith("Moved a to position 2 of 3");
    const up = container.querySelector('[aria-label="Move a up"]') as HTMLButtonElement;
    const lastDown = container.querySelector('[aria-label="Move c down"]') as HTMLButtonElement;
    expect(up.disabled).toBe(true);
    expect(lastDown.disabled).toBe(true);
    unmount();
  });
});
