/**
 * @file format.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests chart value and x formats: units, compact numbers, UTC dates, a dash for missing values.
 * @whererun [SHARED]
 */

import { describe, expect, test } from "vitest";
import { formatValue, formatX } from "@/lib/charts/format";

describe("formatValue", () => {
  test("each format", () => {
    expect(formatValue(1234.4, "number")).toBe("1,234");
    expect(formatValue(1500, "compact")).toBe("1.5K");
    expect(formatValue(0.123, "percent")).toBe("12.3%");
    expect(formatValue(12.5, "currency")).toBe("$12.50");
    expect(formatValue(42.4, "duration")).toBe("42 ms");
  });

  test("missing and non-finite values are a dash", () => {
    for (const v of [Number.NaN, Number.POSITIVE_INFINITY, null, undefined])
      expect(formatValue(v, "number")).toBe("–");
  });
});

describe("in another locale", () => {
  test("numbers, units and dates follow the locale", () => {
    expect(formatValue(1234.4, "number", "de")).toBe("1.234");
    expect(formatValue(42.4, "duration", "de")).toBe("42 ms");
    expect(formatX("2026-12-01T23:30:00Z", "day", "de")).toBe("1. Dez.");
  });
});

describe("formatX", () => {
  test("dates read in UTC whatever the machine zone", () => {
    expect(formatX("2026-12-01T23:30:00Z", "day")).toBe("Dec 1");
    expect(formatX("2026-12-01T14:00:00Z", "hour")).toBe("Dec 1, 14:00");
    expect(formatX("2026-12-01", "month")).toBe("Dec 2026");
  });

  test("a timestamp without a zone is UTC (Analytics Engine sends these)", () => {
    expect(formatX("2026-12-01 14:00:00", "hour")).toBe("Dec 1, 14:00");
  });

  test("category and unparseable dates pass through", () => {
    expect(formatX("North", "category")).toBe("North");
    expect(formatX(3, "category")).toBe("3");
    expect(formatX("soon", "day")).toBe("soon");
  });
});
