/**
 * @file storage-types.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Storage keys: refused before they reach a disk or a bucket.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { assertKey } from "@/lib/storage-types";

describe("assertKey", () => {
  test("accepts plain nested keys", () => {
    expect(assertKey("u/1/a.png")).toBe("u/1/a.png");
  });

  test.each([
    ["a/../b"],
    [".."],
    ["/a"],
    [""],
    ["a\0b"],
    ["a\\b"],
    ["a//b"],
    ["a/"],
    ["x".repeat(513)],
  ])("refuses %j", (key) => {
    expect(() => assertKey(key)).toThrow(expect.objectContaining({ code: "VALIDATION" }));
  });

  test("refuses non-strings", () => {
    expect(() => assertKey(1 as never)).toThrow(expect.objectContaining({ code: "VALIDATION" }));
  });
});
