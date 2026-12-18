/**
 * @file use-change-flash.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description useChangeFlash: no flash on first render, a flash when the value changes, gone after its time.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { CHANGE_FLASH_MS, useChangeFlash } from "@/components/shared/motion/use-change-flash";
import { act, render } from "../../../_helpers/render";

const Value = ({ value }: { value: number | undefined }) => (
  <span {...useChangeFlash(value)}>{value}</span>
);
const flashed = () => document.querySelector("span")?.hasAttribute("data-changed");

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("useChangeFlash", () => {
  test("the first value does not flash", () => {
    render(<Value value={1} />);
    expect(flashed()).toBe(false);
  });

  test("a new value flashes, then settles", () => {
    vi.useFakeTimers();
    const view = render(<Value value={1} />);
    view.rerender(<Value value={2} />);
    expect(flashed()).toBe(true);
    act(() => vi.advanceTimersByTime(CHANGE_FLASH_MS));
    expect(flashed()).toBe(false);
  });

  test("the first loaded value after undefined does not flash", () => {
    const view = render(<Value value={undefined} />);
    view.rerender(<Value value={3} />);
    expect(flashed()).toBe(false);
  });

  test("the same value again does not flash", () => {
    const view = render(<Value value={1} />);
    view.rerender(<Value value={1} />);
    expect(flashed()).toBe(false);
  });
});
