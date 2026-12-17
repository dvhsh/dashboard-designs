/**
 * @file slide-direction.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Slide direction: forward, back and staying put.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { direction } from "@/components/shared/motion/slide-direction";

describe("direction", () => {
  test("forward, back and still", () => {
    expect(direction(0, 2)).toBe(1);
    expect(direction(2, 0)).toBe(-1);
    expect(direction(1, 1)).toBe(0);
  });
});
