/**
 * @file palette-filter.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Palette matching ignores accents and case, on the label and on its keywords.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { paletteFilter } from "@/lib/command/palette-filter";

describe("paletteFilter", () => {
  test("an unaccented query finds an accented label", () => {
    expect(paletteFilter("Réglages", "regl")).toBeGreaterThan(0);
  });

  test("an unaccented query finds an accented keyword", () => {
    expect(paletteFilter("Settings", "parametres", ["Paramètres"])).toBeGreaterThan(0);
  });

  test("no match scores 0", () => {
    expect(paletteFilter("Settings", "x")).toBe(0);
  });
});
