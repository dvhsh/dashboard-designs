/**
 * @file search-expand.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description SearchExpand: opens and focuses, Escape closes and returns focus, a repeat
 *   click while opening keeps it open.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { SearchExpand } from "@/components/shared/motion/search-expand";
import { act, render, stubMedia } from "../../../_helpers/render";

afterEach(() => {
  document.body.innerHTML = "";
});

const field = () => document.querySelector<HTMLInputElement>('input[type="search"]');

const setup = () => {
  stubMedia([]);
  const onClose = vi.fn();
  render(<SearchExpand label="Search" value="" onChange={() => {}} onClose={onClose} />);
  const button = document.querySelector<HTMLButtonElement>('button[aria-label="Search"]');
  if (!button) throw new Error("no button");
  return { onClose, button };
};

describe("SearchExpand", () => {
  test("click opens and focuses the field", () => {
    const { button } = setup();
    act(() => button.click());
    expect(document.activeElement).toBe(field());
    expect(field()?.getAttribute("aria-label")).toBe("Search");
  });

  test("Escape closes, calls onClose and returns focus", () => {
    const { button, onClose } = setup();
    act(() => button.click());
    act(() => {
      field()?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(button);
  });

  test("a second click while opening keeps it open", () => {
    const { button } = setup();
    act(() => button.click());
    act(() => button.click());
    expect(button.getAttribute("aria-expanded")).toBe("true");
  });

  test("tabbing away from an empty field lets focus go on", () => {
    const { button } = setup();
    const next = document.createElement("button");
    document.body.append(next);
    act(() => button.click());
    act(() => next.focus());
    expect(document.activeElement).toBe(next);
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });

  test("reduced motion: the field does not grow", () => {
    stubMedia(["(prefers-reduced-motion: reduce)"]);
    render(<SearchExpand label="Find" value="" onChange={() => {}} />);
    act(() => document.querySelector<HTMLButtonElement>('button[aria-label="Find"]')?.click());
    expect(field()?.style.transform ?? "").not.toMatch(/scale/);
  });
});
