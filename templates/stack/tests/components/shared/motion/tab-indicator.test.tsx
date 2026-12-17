/**
 * @file tab-indicator.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tab indicator: clicks and arrow keys choose tabs; the indicator follows the latest value.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { arrowTarget, TabIndicator } from "@/components/shared/motion/tab-indicator";
import { act, render, stubMedia } from "../../../_helpers/render";

const TABS = [
  { id: "a", label: "A" },
  { id: "b", label: "B" },
  { id: "c", label: "C" },
];

afterEach(() => {
  document.body.innerHTML = "";
});

describe("TabIndicator", () => {
  test("arrow keys wrap", () => {
    expect(arrowTarget("ArrowRight", 2, 3)).toBe(0);
    expect(arrowTarget("ArrowLeft", 0, 3)).toBe(2);
    expect(arrowTarget("End", 0, 3)).toBe(2);
    expect(arrowTarget("x", 0, 3)).toBe(-1);
  });

  test("tab change calls onChange with id", () => {
    stubMedia();
    const onChange = vi.fn();
    const { container } = render(<TabIndicator tabs={TABS} value="a" onChange={onChange} />);
    const tabs = container.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    act(() => tabs[1]?.click());
    act(() => {
      tabs[0]?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    });
    expect(onChange.mock.calls).toEqual([["b"], ["c"]]);
  });

  test("rapid A to B to A leaves indicator under A", () => {
    stubMedia();
    const view = render(<TabIndicator tabs={TABS} value="a" onChange={() => {}} />);
    view.rerender(<TabIndicator tabs={TABS} value="b" onChange={() => {}} />);
    view.rerender(<TabIndicator tabs={TABS} value="a" onChange={() => {}} />);
    const marks = view.container.querySelectorAll("[data-indicator]");
    expect(marks).toHaveLength(1);
    expect(marks[0]?.closest('[role="tab"]')?.textContent).toBe("A");
  });
});
