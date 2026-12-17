/**
 * @file swipe-row.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Swipe row: where a released row settles, by offset and fling speed.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { settle } from "@/components/shared/motion/swipe-row";

describe("settle", () => {
  test("opens past half the action width or on a leftward fling", () => {
    expect(settle(-40, 0, 72)).toBe(-72);
    expect(settle(-30, 0, 72)).toBe(0);
    expect(settle(-10, -400, 72)).toBe(-72);
    expect(settle(-60, 400, 72)).toBe(0);
  });
});
