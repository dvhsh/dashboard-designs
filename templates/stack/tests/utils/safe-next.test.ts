/**
 * @file safe-next.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Open-redirect guard keeps same-origin paths and refuses everything else.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { safeNext } from "@/utils/safe-next";

describe("safeNext", () => {
  test("keeps path, query and hash", () => {
    expect(safeNext("/orgs/1?tab=keys#top")).toBe("/orgs/1?tab=keys#top");
  });

  test.each([
    null,
    undefined,
    "",
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "/\tevil",
    "javascript:alert(1)",
    "orgs",
    "/.//evil.com",
    "/a/..//evil.com",
    "/./\\evil.com",
  ])("refuses %s", (next) => {
    expect(safeNext(next)).toBe("/");
  });
});
