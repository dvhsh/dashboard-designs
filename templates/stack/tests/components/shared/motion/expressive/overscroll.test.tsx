/**
 * @file overscroll.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Elastic overscroll: resistance and the cap.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { rubberBand } from "@/components/shared/motion/expressive/overscroll";

describe("rubberBand", () => {
  test("resists and caps in both directions", () => {
    expect(rubberBand(100)).toBe(30);
    expect(rubberBand(1000)).toBe(44);
    expect(rubberBand(-100)).toBe(-30);
    expect(rubberBand(0)).toBe(0);
  });
});
