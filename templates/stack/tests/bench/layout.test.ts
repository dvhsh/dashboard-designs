/**
 * @file layout.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Reflow and clipping findings.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { clipFindings, reflowFinding } from "../../bench/lib/layout";

describe("reflowFinding", () => {
  test("a page wider than the viewport fails", () => {
    expect(reflowFinding({ scrollWidth: 321, clientWidth: 320 })).not.toBeNull();
  });
  test("a page that fits passes", () => {
    expect(reflowFinding({ scrollWidth: 320, clientWidth: 320 })).toBeNull();
  });
});

describe("clipFindings", () => {
  test("flags only boxes that hold text and cut it off", () => {
    expect(
      clipFindings([
        { label: "a", scrollHeight: 40, clientHeight: 20, hasText: true },
        { label: "b", scrollHeight: 40, clientHeight: 20, hasText: false },
        { label: "c", scrollHeight: 20, clientHeight: 20, hasText: true },
      ]),
    ).toEqual(["clipped: a"]);
  });
});
