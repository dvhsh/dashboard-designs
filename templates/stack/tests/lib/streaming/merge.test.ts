/**
 * @file merge.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests merging streamed items by seq: duplicates drop, both orders, the cap keeps the
 *   newest, and a merge with nothing new returns the same array.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { lastSeq, mergeBySeq } from "@/lib/streaming/merge";

const items = (...seqs: number[]) => seqs.map((seq) => ({ seq }));
const seqs = (list: { seq: number }[]) => list.map((i) => i.seq);

describe("mergeBySeq", () => {
  test("drops seqs already held and sorts", () => {
    expect(seqs(mergeBySeq(items(1, 2), items(2, 4, 3), { order: "asc", max: 10 }))).toEqual([
      1, 2, 3, 4,
    ]);
    expect(seqs(mergeBySeq(items(2, 1), items(3, 2), { order: "desc", max: 10 }))).toEqual([
      3, 2, 1,
    ]);
  });

  test("the cap keeps the newest in either order", () => {
    expect(seqs(mergeBySeq(items(1, 2, 3), items(4), { order: "asc", max: 3 }))).toEqual([2, 3, 4]);
    expect(seqs(mergeBySeq(items(3, 2, 1), items(4), { order: "desc", max: 3 }))).toEqual([
      4, 3, 2,
    ]);
  });

  test("nothing new returns the same array", () => {
    const prev = items(1, 2);
    expect(mergeBySeq(prev, items(2), { order: "asc", max: 10 })).toBe(prev);
    expect(mergeBySeq(prev, [], { order: "asc", max: 10 })).toBe(prev);
  });
});

describe("lastSeq", () => {
  test("highest seq, 0 when empty", () => {
    expect(lastSeq(items(3, 9, 4))).toBe(9);
    expect(lastSeq([])).toBe(0);
  });
});
