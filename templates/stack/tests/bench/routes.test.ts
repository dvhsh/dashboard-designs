/**
 * @file routes.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Bench routes come from NAV, once each.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { NAV } from "@/constants/nav";
import { benchRoutes } from "../../bench/lib/routes";

describe("benchRoutes", () => {
  test("lists every NAV href once, sorted", () => {
    expect(benchRoutes()).toEqual([...new Set(NAV.map((n) => n.href))].sort());
  });
});
