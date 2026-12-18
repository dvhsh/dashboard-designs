/**
 * @file keyboard.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Keyboard walk findings: skip link first, traps, unreached stops, focus indicators, obscured focus.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { outlineDrawn, WALK_CAP, type WalkStop, walkFindings } from "../../bench/lib/keyboard";

const stop = (key: string, over: Partial<WalkStop> = {}): WalkStop => ({
  key,
  label: key,
  skip: false,
  outline: true,
  shadowChanged: false,
  coveredPoints: 0,
  ...over,
});
// The skip link in any language: found by its target, not its words.
const skip = stop("skip", { label: "[Šķíþ~~ ŧó~ çóñŧéñŧ~~~]", skip: true });

describe("walkFindings", () => {
  test("passes a clean walk that starts on the skip link", () => {
    expect(walkFindings([skip, stop("a")], ["a"], { forced: false })).toEqual([]);
  });

  test("fails when the first stop is not the skip link", () => {
    expect(walkFindings([stop("a"), skip], ["a"], { forced: false })).toContain("first-stop: a");
  });

  test("three stops on one element in a row is a trap", () => {
    expect(
      walkFindings([skip, stop("a"), stop("a"), stop("a")], ["a"], { forced: false }),
    ).toContain("trap: a");
  });

  test("an expected element never reached is reported", () => {
    expect(walkFindings([skip, stop("a")], ["a", "b"], { forced: false })).toContain(
      "unreached: b",
    );
  });

  test("a shadow-only indicator passes normally and fails in forced colors", () => {
    const ring = stop("a", { outline: false, shadowChanged: true });
    expect(walkFindings([skip, ring], ["a"], { forced: false })).toEqual([]);
    expect(walkFindings([skip, ring], ["a"], { forced: true })).toContain("no-indicator: a");
  });

  test("no outline and no shadow change fails", () => {
    const bare = stop("a", { outline: false });
    expect(walkFindings([skip, bare], ["a"], { forced: false })).toContain("no-indicator: a");
  });

  test("focus is obscured only when all five points are covered", () => {
    expect(walkFindings([skip, stop("a", { coveredPoints: 4 })], ["a"], { forced: false })).toEqual(
      [],
    );
    expect(
      walkFindings([skip, stop("a", { coveredPoints: 5 })], ["a"], { forced: false }),
    ).toContain("obscured: a");
  });
  test("focus cycling between two elements is a trap", () => {
    const stops = [skip, stop("a"), stop("b"), stop("c"), stop("b"), stop("c")];
    expect(walkFindings(stops, ["a", "b", "c"], { forced: false })).toContain("trap: b");
  });

  test("a walk that hits the cap never wrapped, so it is a trap", () => {
    const stops = [skip, ...Array.from({ length: WALK_CAP - 1 }, (_, i) => stop(`k${i}`))];
    expect(walkFindings(stops, [], { forced: false }).some((f) => f.startsWith("trap"))).toBe(true);
  });
});

describe("outlineDrawn", () => {
  test("a solid visible outline counts", () => {
    expect(outlineDrawn({ style: "solid", width: "2px", color: "rgb(0, 0, 255)" })).toBe(true);
  });
  test("none, zero width and a transparent outline do not count", () => {
    expect(outlineDrawn({ style: "none", width: "2px", color: "rgb(0, 0, 255)" })).toBe(false);
    expect(outlineDrawn({ style: "solid", width: "0px", color: "rgb(0, 0, 255)" })).toBe(false);
    expect(outlineDrawn({ style: "solid", width: "2px", color: "rgba(0, 0, 0, 0)" })).toBe(false);
    expect(outlineDrawn({ style: "solid", width: "2px", color: "transparent" })).toBe(false);
  });
});
