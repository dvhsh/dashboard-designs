/**
 * @file progress-bar.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Progress bar: the reported value stays within 0 and max.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { ProgressBar } from "@/components/shared/motion/progress-bar";
import { render, stubMedia } from "../../../_helpers/render";

const now = (value: number) => {
  stubMedia();
  const view = render(<ProgressBar value={value} max={100} label="Upload" />);
  const bar = view.container.querySelector('[role="progressbar"]');
  const out = bar?.getAttribute("aria-valuenow");
  view.unmount();
  return out;
};

describe("ProgressBar", () => {
  test("clamps -5 and 150", () => {
    expect(now(-5)).toBe("0");
    expect(now(150)).toBe("100");
    expect(now(42)).toBe("42");
  });
});
