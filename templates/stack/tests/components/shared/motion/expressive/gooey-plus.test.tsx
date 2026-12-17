/**
 * @file gooey-plus.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description GooeyPlus: a menu button; arrows move, Escape closes and returns focus.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { GooeyPlus } from "@/components/shared/motion/expressive/gooey-plus";
import { act, render, stubMedia } from "../../../../_helpers/render";

afterEach(() => {
  document.body.innerHTML = "";
});

const key = (el: Element | null, k: string) =>
  act(() => {
    el?.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
  });

describe("GooeyPlus", () => {
  test("opens, arrows move, Escape closes and returns focus", () => {
    stubMedia(["(prefers-reduced-motion: reduce)"]);
    const onNote = vi.fn();
    const view = render(
      <GooeyPlus
        label="Create"
        actions={[
          { label: "Note", onSelect: onNote },
          { label: "Task", onSelect: () => {} },
        ]}
      />,
    );
    const plus = view.container.querySelector<HTMLButtonElement>('button[aria-label="Create"]');
    act(() => plus?.click());
    expect(plus?.getAttribute("aria-expanded")).toBe("true");
    const items = () => [...view.container.querySelectorAll<HTMLElement>('[role="menuitem"]')];
    expect(document.activeElement).toBe(items()[0]);
    key(document.activeElement, "ArrowDown");
    expect(document.activeElement).toBe(items()[1]);
    key(document.activeElement, "Escape");
    expect(plus?.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(plus);
    act(() => plus?.click());
    act(() => items()[0]?.click());
    expect(onNote).toHaveBeenCalledTimes(1);
  });
});
