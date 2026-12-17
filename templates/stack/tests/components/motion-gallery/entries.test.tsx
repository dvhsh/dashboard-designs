/**
 * @file entries.test.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The /motion gallery lists every motion component: a new file in
 *   src/components/shared/motion/ without an entry fails here.
 * @whererun [SERVER]
 */

import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { GALLERY_ENTRIES } from "@/components/motion-gallery/entries";

const DIR = join(process.cwd(), "src/components/shared/motion");

/** Component files: hooks (`use-*`) are building blocks, not things to look at. */
const components = (): string[] =>
  readdirSync(DIR, { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith(".tsx") && !f.split("/").pop()?.startsWith("use-"))
    .map((f) => f.replace(/\.tsx$/, ""))
    .sort();

describe("motion gallery", () => {
  test("every motion component has an entry, and every entry a file", () => {
    expect(GALLERY_ENTRIES.map((e) => e.file).sort()).toEqual(components());
  });

  test("the tier matches the folder", () => {
    for (const entry of GALLERY_ENTRIES)
      expect(entry.tier).toBe(entry.file.startsWith("expressive/") ? "expressive" : "strict");
  });
});
