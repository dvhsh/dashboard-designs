/**
 * @file types.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Collection definitions refuse unsafe names; page sizes are clamped.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import {
  assertId,
  assertName,
  cleanFields,
  cleanWhere,
  defineCollection,
  PAGE,
  pageSize,
} from "@/lib/db/types";
import { AppError } from "@/lib/errors";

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

  test("cleanWhere keeps scalars, drops undefined, refuses the rest", () => {
    expect(cleanWhere({ a: 1, b: "x", c: null, d: true, e: undefined })).toEqual({
      a: 1,
      b: "x",
      c: null,
      d: true,
    });
    for (const bad of [{ a: {} }, { a: [] }, { $or: 1 }, { "a.b": 1 }, { _id: "x" }])
      expect(() => cleanWhere(bad)).toThrow(AppError);
  });

  test("cleanFields drops undefined and id, refuses bad keys", () => {
    expect(cleanFields({ a: 1, id: "x", b: undefined, c: { x: 1 } })).toEqual({
      a: 1,
      c: { x: 1 },
    });
    expect(() => cleanFields({ _id: 1 })).toThrow(AppError);
  });

  test("assertId accepts only non-empty strings", () => {
    expect(assertId("x")).toBe("x");
    expect(() => assertId({})).toThrow(AppError);
    expect(() => assertId("")).toThrow(AppError);
  });
});
