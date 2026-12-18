/**
 * @file fold.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Matching ignores accents, case and ß.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { foldContains, foldSearch } from "@/lib/command/fold";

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

describe("foldContains", () => {
  test("matches across accents, case and ß", () => {
    expect(foldContains("Café Ünïon", "cafe un")).toBe(true);
    expect(foldContains("Straße", "strasse")).toBe(true);
  });

  test("no match is false", () => {
    expect(foldContains("abc", "x")).toBe(false);
  });
});
