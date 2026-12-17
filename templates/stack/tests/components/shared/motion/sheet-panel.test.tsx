/**
 * @file sheet-panel.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sheet panel: whether a released bottom sheet closes, by drag distance and fling speed.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { settleSheet } from "@/components/shared/motion/sheet-panel";

describe("settleSheet", () => {
  test("closes past the offset or on a downward fling", () => {
    expect(settleSheet(120, 0)).toBe("close");
    expect(settleSheet(40, 0)).toBe("open");
    expect(settleSheet(10, 600)).toBe("close");
  });

  test("an upward drag or fling stays open", () => {
    expect(settleSheet(-200, -900)).toBe("open");
    expect(settleSheet(120, -900)).toBe("open");
  });
});
