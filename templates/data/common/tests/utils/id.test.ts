/**
 * @file id.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description UUIDv7 ids are well-formed and sort by creation time.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { newId } from "@/utils/id";

describe("newId", () => {
  test("is a version 7, variant 1 UUID", () => {
    expect(newId()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  test("sorts by time", () => {
    const a = newId(1_600_000_000_000);
    const b = newId(1_700_000_000_000);
    expect(a < b).toBe(true);
  });

  test("ids from the same millisecond still count up", () => {
    const ids = Array.from({ length: 5000 }, () => newId(1_800_000_000_000));
    expect([...ids].sort()).toEqual(ids);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("a clock that steps back never produces a smaller id", () => {
    const later = newId(1_900_000_000_000);
    expect(newId(1_000) > later).toBe(true);
  });
});
