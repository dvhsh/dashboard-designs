/**
 * @file calendar-date.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description ISO dates parse strictly, round-trip, and never shift with the time zone.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { dayAfterIso, parseIsoDate, toIsoDate } from "@/lib/dates/calendar-date";

describe("parseIsoDate", () => {
  test("round-trips through toIsoDate", () => {
    const d = parseIsoDate("2026-12-17");
    expect(d && toIsoDate(d)).toBe("2026-12-17");
  });

  test.each(["2026-02-30", "17/12/2026", "2026-1-5", "", undefined, null])("rejects %s", (s) => {
    expect(parseIsoDate(s)).toBeNull();
  });
});

describe("dayAfterIso", () => {
  test("crosses the year in any time zone", () => {
    expect(dayAfterIso("2026-12-31")).toBe("2027-01-01");
  });
});
