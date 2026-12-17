/**
 * @file slug.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Heading slugs: punctuation and code dropped, empty text falls back, repeats suffixed.
 * @whererun [SERVER]
 */
import { describe, expect, test } from "vitest";
import { createSlugger, slugify } from "@/components/mdx/slug";

describe("slugify", () => {
  test("drops punctuation and backticks", () => {
    expect(slugify("Install `bun` now!")).toBe("install-bun-now");
  });

  test("text with no letters or digits falls back", () => {
    expect(slugify("🚀")).toBe("section");
  });
});

describe("createSlugger", () => {
  test("suffixes repeats on one page", () => {
    const slug = createSlugger();
    expect([slug("Setup"), slug("Setup"), slug("Setup")]).toEqual(["setup", "setup-1", "setup-2"]);
  });

  test("a suffixed id never repeats a heading that already has that text", () => {
    const slug = createSlugger();
    expect([slug("Setup"), slug("Setup"), slug("Setup 1")]).toEqual([
      "setup",
      "setup-1",
      "setup-1-1",
    ]);
  });
});
