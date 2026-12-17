/**
 * @file tap.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Desktop target size (WCAG 2.5.8): 24 px, or 24 px circles that do not overlap.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { spacingFindings } from "../../bench/lib/tap";

const r = (label: string, x: number, inline = false) => ({ label, x, y: 0, w: 20, h: 20, inline });

describe("spacingFindings", () => {
  test("a lone small target passes", () => {
    expect(spacingFindings([r("a", 0)])).toEqual([]);
  });
  test("small targets with centres 24 px apart pass", () => {
    expect(spacingFindings([r("a", 0), r("b", 24)])).toEqual([]);
  });
  test("small targets with centres 20 px apart both fail", () => {
    expect(spacingFindings([r("a", 0), r("b", 20)])).toEqual([
      "target-size: a 20x20",
      "target-size: b 20x20",
    ]);
  });
  test("inline links are exempt", () => {
    expect(spacingFindings([r("a", 0, true), r("b", 20, true)])).toEqual([]);
  });
  test("a 24 px target never fails; a small one overlapping it does", () => {
    expect(
      spacingFindings([{ label: "a", x: 0, y: 0, w: 24, h: 24, inline: false }, r("b", 20)]),
    ).toEqual(["target-size: b 20x20"]);
  });
  test("a target with no area is not on screen and never fails", () => {
    expect(
      spacingFindings([{ label: "g", x: 0, y: 0, w: 0, h: 0, inline: false }, r("b", 0)]),
    ).toEqual([]);
  });
  test("a small target whose circle reaches into a full-size target fails", () => {
    expect(
      spacingFindings([
        { label: "icon", x: 0, y: 0, w: 16, h: 16, inline: false },
        { label: "big", x: 18, y: 0, w: 40, h: 40, inline: false },
      ]),
    ).toEqual(["target-size: icon 16x16"]);
  });
});
