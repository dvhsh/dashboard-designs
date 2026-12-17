/**
 * @file spotlight.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Spotlight: follows a fine pointer; off under reduced motion.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { Spotlight } from "@/components/shared/motion/expressive/spotlight";
import { act, render, stubMedia } from "../../../../_helpers/render";

describe("Spotlight", () => {
  test("tracks the pointer", () => {
    stubMedia(["(pointer: fine)"]);
    const view = render(<Spotlight>x</Spotlight>);
    const box = view.container.firstElementChild as HTMLElement;
    act(() => {
      box.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 30, clientY: 40 }));
    });
    expect(box.style.getPropertyValue("--spot-x")).toBe("30px");
    view.unmount();
  });

  test("off under reduced motion", () => {
    stubMedia(["(pointer: fine)", "(prefers-reduced-motion: reduce)"]);
    const view = render(<Spotlight>x</Spotlight>);
    const box = view.container.firstElementChild as HTMLElement;
    act(() => {
      box.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 30, clientY: 40 }));
    });
    expect(box.style.getPropertyValue("--spot-x")).toBe("");
    expect(box.classList.contains("spotlight")).toBe(false);
    view.unmount();
  });
});
