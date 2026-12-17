/**
 * @file animated-number.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Animated number: screen readers and reduced motion get the final value.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { AnimatedNumber } from "@/components/shared/motion/animated-number";
import { render, stubMedia } from "../../../_helpers/render";

describe("AnimatedNumber", () => {
  test("shows final value under reduced motion", () => {
    stubMedia(["(prefers-reduced-motion: reduce)"]);
    const view = render(<AnimatedNumber value={0} />);
    view.rerender(<AnimatedNumber value={12345} />);
    expect(view.container.textContent).toBe("12,34512,345");
    view.unmount();
  });

  test("screen readers always get the final value", () => {
    stubMedia();
    const view = render(<AnimatedNumber value={0} format={(n) => `${Math.round(n)}%`} />);
    view.rerender(<AnimatedNumber value={80} format={(n) => `${Math.round(n)}%`} />);
    expect(view.container.querySelector(".sr-only")?.textContent).toBe("80%");
    view.unmount();
  });
});
