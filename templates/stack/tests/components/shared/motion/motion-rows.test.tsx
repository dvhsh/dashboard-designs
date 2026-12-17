/**
 * @file motion-rows.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Motion rows: per-row layout animation stops above the row limit.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { animatesLayout, MotionRows } from "@/components/shared/motion/motion-rows";
import { render, stubMedia } from "../../../_helpers/render";

describe("animatesLayout", () => {
  test("on up to the limit, off above it", () => {
    expect(animatesLayout(100)).toBe(true);
    expect(animatesLayout(101)).toBe(false);
  });

  test("above the limit rows leave at once, with no exit animation", () => {
    stubMedia();
    const rows = Array.from({ length: 102 }, (_, i) => String(i));
    const view = render(<MotionRows rows={rows} getId={(r) => r} render={(r) => r} />);
    view.rerender(<MotionRows rows={rows.slice(1)} getId={(r) => r} render={(r) => r} />);
    expect(view.container.querySelectorAll("li")).toHaveLength(101);
    view.unmount();
  });
});
