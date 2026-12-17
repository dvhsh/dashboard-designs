/**
 * @file chord.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests chord matching and formatting: Mod is Command on Apple and Ctrl elsewhere, extra modifiers never match.
 * @whererun [SHARED]
 */

import { describe, expect, test } from "vitest";
import { formatChord, isApple, matchesChord, normalizeChord } from "@/lib/command/chord";

const ev = (
  key: string,
  mods: Partial<Record<"metaKey" | "ctrlKey" | "altKey" | "shiftKey", boolean>> = {},
) => ({
  key,
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  ...mods,
});

describe("matchesChord", () => {
  test("Mod is meta on apple, ctrl elsewhere", () => {
    expect(matchesChord(ev("k", { metaKey: true }), ["Mod", "K"], true)).toBe(true);
    expect(matchesChord(ev("k", { metaKey: true }), ["Mod", "K"], false)).toBe(false);
    expect(matchesChord(ev("k", { ctrlKey: true }), ["Mod", "K"], false)).toBe(true);
    expect(matchesChord(ev("k", { ctrlKey: true }), ["Mod", "K"], true)).toBe(false);
  });

  test("extra modifier does not match", () => {
    expect(matchesChord(ev("K", { metaKey: true, shiftKey: true }), ["Mod", "K"], true)).toBe(
      false,
    );
    expect(matchesChord(ev("k"), ["Mod", "K"], true)).toBe(false);
  });

  test("? matches on key", () => {
    expect(matchesChord(ev("?", { shiftKey: true }), ["?"], true)).toBe(true);
    expect(matchesChord(ev("/"), ["?"], true)).toBe(false);
  });

  test("Alt chord uses key case-insensitively", () => {
    expect(matchesChord(ev("R", { altKey: true }), ["Alt", "R"], false)).toBe(true);
    expect(matchesChord(ev("r", { altKey: true }), ["Alt", "R"], false)).toBe(true);
  });

  test("Alt on apple matches the physical key through code", () => {
    // Option+R types "®" on a Mac; the chord still matches.
    expect(matchesChord({ ...ev("®", { altKey: true }), code: "KeyR" }, ["Alt", "R"], true)).toBe(
      true,
    );
  });
});

describe("formatChord", () => {
  test("formats per platform", () => {
    expect(formatChord(["Mod", "K"], true)).toBe("⌘K");
    expect(formatChord(["Mod", "K"], false)).toBe("Ctrl K");
    expect(formatChord(["Alt", "R"], true)).toBe("⌥R");
    expect(formatChord(["Alt", "R"], false)).toBe("Alt R");
    expect(formatChord(["?"], false)).toBe("?");
  });
});

describe("normalizeChord", () => {
  test("ignores modifier order and key case", () => {
    expect(normalizeChord(["Shift", "Mod", "k"])).toBe(normalizeChord(["Mod", "Shift", "K"]));
  });
});

describe("isApple", () => {
  test("detects Mac and iOS", () => {
    expect(isApple({ platform: "MacIntel", userAgent: "" })).toBe(true);
    expect(isApple({ platform: "", userAgent: "iPhone OS 18" })).toBe(true);
    expect(isApple({ platform: "Win32", userAgent: "Windows" })).toBe(false);
    expect(isApple(undefined)).toBe(false);
  });

  describe("AltGr", () => {
    test("a caseless key typed with AltGr (Ctrl+Alt) matches", () => {
      expect(matchesChord(ev("?", { ctrlKey: true, altKey: true }), ["?"], false)).toBe(true);
      expect(matchesChord(ev("k", { ctrlKey: true, altKey: true }), ["Mod", "K"], false)).toBe(
        false,
      );
    });
  });
});
