/**
 * @file motion-rows.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Motion rows: per-row layout animation stops above the row limit.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { animatesLayout } from "@/components/shared/motion/motion-rows";

describe("animatesLayout", () => {
  test("on up to the limit, off above it", () => {
    expect(animatesLayout(100)).toBe(true);
    expect(animatesLayout(101)).toBe(false);
  });
});
