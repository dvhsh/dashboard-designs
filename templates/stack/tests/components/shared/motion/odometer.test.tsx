/**
 * @file odometer.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Odometer: screen readers get the formatted value only, also
 *   mid-change; reduced motion shows final digits with no roll.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { Odometer } from "@/components/shared/motion/odometer";
import { render, stubMedia } from "../../../_helpers/render";

const readable = (root: HTMLElement) =>
  [...root.querySelectorAll(".sr-only")].map((n) => n.textContent).join("");

describe("Odometer", () => {
  test("the readable text is the formatted value, before and after a change", () => {
    stubMedia();
    const view = render(<Odometer value={1234} />);
    expect(readable(view.container)).toBe("1,234");
    view.rerender(<Odometer value={1299} />);
    expect(readable(view.container)).toBe("1,299");
    for (const column of view.container.querySelectorAll("[data-digit]"))
      expect(column.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  test("reduced motion: final digits, no rolling columns", () => {
    stubMedia(["(prefers-reduced-motion: reduce)"]);
    const view = render(<Odometer value={42} />);
    expect(view.container.querySelectorAll("[data-digit]")).toHaveLength(0);
    expect(view.container.textContent).toContain("42");
  });
});
