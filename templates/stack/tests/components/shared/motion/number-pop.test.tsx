/**
 * @file number-pop.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description NumberPop: the readable text follows the value.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { NumberPop } from "@/components/shared/motion/number-pop";
import { render, stubMedia } from "../../../_helpers/render";

const readable = (root: HTMLElement) =>
  [...root.querySelectorAll(".sr-only")].map((n) => n.textContent).join("");

describe("NumberPop", () => {
  test("the readable text follows the value", () => {
    stubMedia();
    const view = render(<NumberPop value={3} />);
    view.rerender(<NumberPop value={4} />);
    expect(readable(view.container)).toBe("4");
  });
});
