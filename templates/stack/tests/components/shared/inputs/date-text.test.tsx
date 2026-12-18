/**
 * @file date-text.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A reversed range stays on screen as a draft and is never handed to the caller; a valid or cleared one is.
 * @whererun [CLIENT]
 */

import { parseDate } from "@internationalized/date";
import { describe, expect, test } from "vitest";
import { rangeUpdate } from "@/components/shared/inputs/date-text";

const r = (from: string, to: string) => ({ start: parseDate(from), end: parseDate(to) });

describe("rangeUpdate", () => {
  test("a reversed range is a draft and emits nothing", () => {
    const u = rangeUpdate(r("2026-03-10", "2026-03-01"));
    expect(u.draft).not.toBeNull();
    expect(u.emit).toBeUndefined();
  });

  test("a valid range emits ISO strings and clears the draft", () => {
    expect(rangeUpdate(r("2026-03-01", "2026-03-10"))).toEqual({
      draft: null,
      emit: { from: "2026-03-01", to: "2026-03-10" },
    });
  });

  test("clearing emits null", () => {
    expect(rangeUpdate(null)).toEqual({ draft: null, emit: null });
  });
});
