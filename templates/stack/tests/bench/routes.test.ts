/**
 * @file routes.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Bench routes come from NAV, once each.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { NAV } from "@/constants/nav";
import { BENCH_SKIP, benchRoutes } from "../../bench/lib/routes";

describe("benchRoutes", () => {
  test("lists every NAV href once, sorted, except the skipped ones", () => {
    const expected = [...new Set(NAV.map((n) => n.href as string))]
      .filter((href) => !(href in BENCH_SKIP))
      .sort();
    expect(benchRoutes()).toEqual(expected);
    expect(benchRoutes()).not.toContain("/settings");
  });

  test("every skipped route is still in NAV, so the list never outlives its pages", () => {
    const hrefs = new Set<string>(NAV.map((n) => n.href));
    for (const route of Object.keys(BENCH_SKIP)) expect(hrefs.has(route)).toBe(true);
  });
});
