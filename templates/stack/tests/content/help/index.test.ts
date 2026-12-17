/**
 * @file index.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The help registry: unknown slugs (prototype keys included) give null, and the
 *   index sorts by order, then title.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";

vi.mock("@/content/help/getting-started.mdx", () => ({}));
vi.mock("@/content/help/keyboard-shortcuts.mdx", () => ({}));

const { helpPage, sortHelp } = await import("@/content/help/index");

describe("helpPage", () => {
  test("unknown and prototype slugs give null", () => {
    for (const slug of ["nope", "__proto__", "constructor", "toString"])
      expect(helpPage(slug)).toBeNull();
  });

  test("a registered slug gives its loader", () => {
    expect(typeof helpPage("getting-started")).toBe("function");
  });
});

describe("sortHelp", () => {
  test("orders by order, then title", () => {
    const entry = (slug: string, title: string, order: number) => ({
      slug,
      title,
      summary: "",
      order,
    });
    expect(
      sortHelp([entry("c", "Zeta", 2), entry("b", "Beta", 1), entry("a", "Alpha", 2)]).map(
        (e) => e.slug,
      ),
    ).toEqual(["b", "a", "c"]);
  });
});
