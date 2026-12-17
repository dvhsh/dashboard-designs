/**
 * @file text-swap.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description TextSwap: the readable copy only ever holds the current text.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { TextSwap } from "@/components/shared/motion/text-swap";
import { render, stubMedia } from "../../../_helpers/render";

describe("TextSwap", () => {
  test("the readable copy holds only the new text", () => {
    stubMedia();
    const view = render(<TextSwap text="Save" />);
    view.rerender(<TextSwap text="Saving" />);
    const live = view.container.querySelector("[data-current]");
    expect(live?.textContent).toBe("Saving");
    const shown = view.container.querySelectorAll('[aria-hidden="true"]');
    for (const node of shown) expect(node.closest("[data-current]")).toBeNull();
  });

  test("reduced motion: the new text does not travel", () => {
    stubMedia(["(prefers-reduced-motion: reduce)"]);
    const view = render(<TextSwap text="Save" />);
    view.rerender(<TextSwap text="Saved" />);
    const shown = [...view.container.querySelectorAll<HTMLElement>('[aria-hidden="true"]')];
    for (const node of shown) expect(node.style.transform).not.toMatch(/translate/);
  });
});
