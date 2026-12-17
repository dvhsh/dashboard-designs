/**
 * @file text-decode.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description TextDecode: readable text is always the final text; reduced motion shows it at once.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { TextDecode } from "@/components/shared/motion/expressive/text-decode";
import { DECODE_STEP_MS } from "@/constants/motion";
import { act, render, stubMedia } from "../../../../_helpers/render";

afterEach(() => vi.useRealTimers());

const shown = (root: HTMLElement) => root.querySelector('[aria-hidden="true"]')?.textContent;

describe("TextDecode", () => {
  test("readable text is final at every tick, and the glyphs settle", () => {
    vi.useFakeTimers();
    stubMedia();
    const view = render(<TextDecode text="ACCESS" />);
    for (let i = 0; i < 4; i++) {
      expect(view.container.querySelector(".sr-only")?.textContent).toBe("ACCESS");
      act(() => vi.advanceTimersByTime(DECODE_STEP_MS));
    }
    act(() => vi.advanceTimersByTime(DECODE_STEP_MS * 100));
    expect(shown(view.container)).toBe("ACCESS");
  });

  test("reduced motion: final text at once", () => {
    stubMedia(["(prefers-reduced-motion: reduce)"]);
    const view = render(<TextDecode text="ACCESS" />);
    expect(shown(view.container)).toBe("ACCESS");
  });
});
