/**
 * @file stats.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Median of bench samples.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { median } from "../../bench/lib/stats";

describe("median", () => {
  test("odd and even counts", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(2.5);
  });

  test("no samples throws", () => {
    expect(() => median([])).toThrow();
  });
});
