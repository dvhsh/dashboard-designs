/**
 * @file page-window.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the numbered pager window: first, last, current and neighbours, gaps between.
 * @whererun [SHARED]
 */

import { describe, expect, test } from "vitest";
import { pageWindow } from "@/lib/data-views/page-window";

describe("pageWindow", () => {
  test("one page", () => expect(pageWindow(1, 1)).toEqual([1]));
  test("gaps on both sides", () =>
    expect(pageWindow(5, 10)).toEqual([1, "gap", 4, 5, 6, "gap", 10]));
  test("no gap for adjacent pages", () => expect(pageWindow(2, 4)).toEqual([1, 2, 3, 4]));
  test("current past the end is clamped", () => expect(pageWindow(99, 3)).toEqual([1, 2, 3]));
});
