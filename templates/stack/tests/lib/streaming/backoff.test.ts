/**
 * @file backoff.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the reconnect delay: doubles per attempt, caps, and jitters between 0 and the
 *   ceiling.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { STREAM_BACKOFF } from "@/constants/streaming";
import { backoffDelay } from "@/lib/streaming/backoff";

describe("backoffDelay", () => {
  test("doubles and caps at the ceiling", () => {
    const top = () => 1;
    expect([0, 1, 2, 3, 4, 5, 6, 20].map((a) => backoffDelay(a, STREAM_BACKOFF, top))).toEqual([
      1000, 2000, 4000, 8000, 16000, 30000, 30000, 30000,
    ]);
  });

  test("jitter stays between half the ceiling and the ceiling", () => {
    expect(backoffDelay(3, STREAM_BACKOFF, () => 0)).toBe(4000);
    for (let i = 0; i < 50; i++) {
      const d = backoffDelay(2, STREAM_BACKOFF);
      expect(d).toBeGreaterThanOrEqual(2000);
      expect(d).toBeLessThanOrEqual(4000);
    }
  });
});
