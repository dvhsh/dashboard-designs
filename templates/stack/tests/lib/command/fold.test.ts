/**
 * @file fold.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Matching ignores accents, case and ß.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { foldContains, foldContainsWords, foldSearch } from "@/lib/command/fold";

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

describe("foldContainsWords", () => {
  test("every word must appear, in any order, accents and case ignored", () => {
    expect(foldContainsWords("Invoice record 1990", "Invoice 1990")).toBe(true);
    expect(foldContainsWords("Invoice record 1990", "1990  invoice")).toBe(true);
    expect(foldContainsWords("Café record 7", "cafe 7")).toBe(true);
    expect(foldContainsWords("Invoice record 1990", "invoice 2000")).toBe(false);
  });

  test("an empty query matches everything", () => {
    expect(foldContainsWords("anything", "   ")).toBe(true);
  });
});
