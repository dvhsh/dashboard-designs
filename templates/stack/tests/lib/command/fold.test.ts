/**
 * @file fold.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Palette matching ignores accents and case, on the label and on its keywords.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { foldContains, foldSearch, paletteFilter } from "@/lib/command/fold";

describe("foldSearch", () => {
  test("drops accents and case", () => {
    expect(foldSearch("Résumé")).toBe("resume");
  });

  test("sharp s folds to ss", () => {
    expect(foldSearch("Straße")).toBe("strasse");
    expect(foldSearch("STRAẞE")).toBe("strasse");
  });

  test("dotted capital I folds without throwing", () => {
    expect(foldSearch("İstanbul")).toContain("istanbul");
  });
});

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

describe("foldContains", () => {
  test("matches across accents, case and ß", () => {
    expect(foldContains("Café Ünïon", "cafe un")).toBe(true);
    expect(foldContains("Straße", "strasse")).toBe(true);
  });

  test("no match is false", () => {
    expect(foldContains("abc", "x")).toBe(false);
  });
});
