/**
 * @file check-draw.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description CheckDraw: drawn at once under reduced motion; CheckboxCheck keeps the native
 *   checkbox's behaviour.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { CheckDraw } from "@/components/shared/motion/check-draw";
import { CheckboxCheck } from "@/components/shared/motion/checkbox-check";
import { act, render, stubMedia } from "../../../_helpers/render";

describe("CheckDraw", () => {
  test("reduced motion: drawn at once", () => {
    stubMedia(["(prefers-reduced-motion: reduce)"]);
    const view = render(<CheckDraw drawn />);
    expect(view.container.querySelector("path")?.dataset.drawn).toBe("instant");
  });

  test("CheckboxCheck toggles like a checkbox", () => {
    stubMedia();
    const onChange = vi.fn();
    const view = render(<CheckboxCheck checked={false} onCheckedChange={onChange} label="Pin" />);
    const box = view.container.querySelector<HTMLInputElement>('input[type="checkbox"]');
    expect(box?.getAttribute("aria-label")).toBe("Pin");
    act(() => box?.click());
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
