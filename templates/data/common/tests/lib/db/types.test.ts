/**
 * @file types.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Collection definitions refuse unsafe names; page sizes are clamped.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { assertName, defineCollection, PAGE, pageSize } from "@/lib/db/types";

describe("db types", () => {
  test("pageSize clamps to 1..max and defaults", () => {
    expect(pageSize(undefined)).toBe(PAGE.default);
    expect(pageSize(0)).toBe(1);
    expect(pageSize(10_000)).toBe(PAGE.max);
    expect(pageSize(2.7)).toBe(2);
  });

  test.each(['x"; drop table y', "a-b", "1a", "", "a".repeat(64)])("refuses %s", (name) => {
    expect(() => assertName(name)).toThrow(/Invalid db name/);
  });

  test("defineCollection checks the name and every index field", () => {
    expect(defineCollection("ok_name", [{ fields: ["a"] }]).name).toBe("ok_name");
    expect(() => defineCollection("ok", [{ fields: ["bad field"] }])).toThrow();
  });
});
