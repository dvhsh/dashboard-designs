/**
 * @file speed.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Speed gate: a median regresses only past both the ratio and the floor; a baseline route missing from the run fails; no baseline file reads as null.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { compareSpeed, loadBaseline, type SpeedResult } from "../../bench/lib/speed";

const row = (ms: number) => ({
  ttfbCold: ms,
  ttfbWarm: ms,
  lcpCold: ms,
  lcpWarm: ms,
  clickToContent: ms,
});
const one = (ms: number): SpeedResult => ({ "/a": row(ms) });

describe("compareSpeed", () => {
  test("small or proportionally small changes pass", () => {
    expect(compareSpeed(one(120), one(100))).toEqual([]); // 20 %, but only 20 ms
    expect(compareSpeed(one(1030), one(1000))).toEqual([]); // 30 ms, but only 3 %
    expect(compareSpeed(one(50), one(100))).toEqual([]); // faster
  });

  test("worse by both the ratio and the floor fails, naming route and metric", () => {
    const found = compareSpeed(
      { "/a": { ...row(100), lcpCold: 240 } },
      { "/a": { ...row(100), lcpCold: 200 } },
    );
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("/a");
    expect(found[0]).toContain("lcpCold");
  });

  test("a baseline route missing from the run fails; a new route passes", () => {
    expect(compareSpeed({ "/b": row(1) }, one(100))).toEqual([expect.stringContaining("/a")]);
    expect(compareSpeed({ ...one(100), "/new": row(9999) }, one(100))).toEqual([]);
  });
});

describe("loadBaseline", () => {
  test("a missing file is null", () => {
    expect(loadBaseline("bench/speed/does-not-exist.json")).toBeNull();
  });
});
