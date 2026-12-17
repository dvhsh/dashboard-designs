/**
 * @file shortcuts.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the shortcut registry: ids are unique and no two shortcuts share a chord in one scope.
 * @whererun [SHARED]
 */

import { describe, expect, test } from "vitest";
import { SHORTCUTS } from "@/constants/shortcuts";
import { normalizeChord } from "@/lib/command/chord";

describe("SHORTCUTS", () => {
  test("ids are unique", () => {
    expect(new Set(SHORTCUTS.map((s) => s.id)).size).toBe(SHORTCUTS.length);
  });

  test("no duplicate chords per scope", () => {
    const chords = new Set(SHORTCUTS.map((s) => `${s.scope}:${normalizeChord(s.keys)}`));
    expect(chords.size).toBe(SHORTCUTS.length);
  });

  test("ships the palette, sheet and sample shortcuts", () => {
    expect(SHORTCUTS.map((s) => s.id)).toEqual(
      expect.arrayContaining(["open-palette", "show-shortcuts", "refresh-activity"]),
    );
  });
});
