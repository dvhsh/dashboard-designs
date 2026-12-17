/**
 * @file text-reveal.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description TextReveal: reads as one string; the animated words are hidden.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { TextReveal } from "@/components/shared/motion/text-reveal";
import { render, stubMedia } from "../../../_helpers/render";

describe("TextReveal", () => {
  test("reads as the whole string; the words are hidden", () => {
    stubMedia();
    const view = render(<TextReveal text="Hello there world" />);
    expect(view.container.querySelector(".sr-only")?.textContent).toBe("Hello there world");
    expect(view.container.querySelectorAll('[aria-hidden="true"] [data-word]')).toHaveLength(3);
  });
});
