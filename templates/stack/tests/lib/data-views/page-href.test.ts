/**
 * @file page-href.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests building a list URL from the current params and a patch.
 * @whererun [SHARED]
 */

import { describe, expect, test } from "vitest";
import { pageHref } from "@/lib/data-views/page-href";

describe("pageHref", () => {
  test("keeps other params and sets the patched one", () => {
    expect(pageHref("/records", new URLSearchParams("q=a&page=3"), { page: "4" })).toBe(
      "/records?q=a&page=4",
    );
  });
  test("null and empty delete; nothing left gives the bare path", () => {
    expect(pageHref("/records", new URLSearchParams("page=3"), { page: null })).toBe("/records");
    expect(pageHref("/records", new URLSearchParams("q=a"), { q: "" })).toBe("/records");
  });
  test("does not change the params passed in", () => {
    const p = new URLSearchParams("q=a");
    pageHref("/r", p, { q: "b" });
    expect(p.get("q")).toBe("a");
  });
});
