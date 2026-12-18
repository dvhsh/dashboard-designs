/**
 * @file pseudo.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description What counts as plain English left on an en-XA page: words outside the brackets
 *   every en-XA message carries, never URLs or symbols.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { leftoverEnglish } from "../../bench/lib/pseudo";

describe("leftoverEnglish", () => {
  test("a word outside the brackets is left over", () => {
    expect(leftoverEnglish("[Ŕéçóŕđš~~~] Records")).toEqual(["Records"]);
  });

  test("bracketed text, symbols, short tokens and URLs are not", () => {
    expect(leftoverEnglish("[Šáṽé~~] ⌘K · 12 of 40")).toEqual([]);
    expect(leftoverEnglish("https://x.dev/docs and [Ĥéĺṗ~~]")).toEqual(["and"]);
  });

  test("a message holding another message (a label inside a summary) is all bracketed", () => {
    expect(leftoverEnglish("[[Ṽíšíŧš~~] ŕóšé~ Nov 1 ŧó~ Dec 17]")).toEqual([]);
  });

  test("each word is reported once", () => {
    expect(leftoverEnglish("Save [x] Save")).toEqual(["Save"]);
  });
});
