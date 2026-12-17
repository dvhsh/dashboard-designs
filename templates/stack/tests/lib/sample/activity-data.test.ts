/**
 * @file activity-data.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the sample activity store: archiving removes one event and an unknown id
 *   fails (which rolls the optimistic removal back); `after` returns newer events; the ticker runs
 *   only while someone listens.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import {
  ACTIVITY_TICK_MS,
  type ActivityEvent,
  archiveActivity,
  listActivity,
  listActivityAfter,
  subscribeActivity,
} from "@/lib/sample/activity-data";

afterEach(() => vi.useRealTimers());

describe("sample activity", () => {
  test("archive removes the event; unknown ids throw", async () => {
    const before = await listActivity();
    await archiveActivity("e2");
    expect((await listActivity()).map((e) => e.id)).toEqual(
      before.map((e) => e.id).filter((id) => id !== "e2"),
    );
    await expect(archiveActivity("e2")).rejects.toThrow("no event e2");
  });

  test("after returns only newer events, newest first", async () => {
    expect((await listActivityAfter(2)).map((e) => e.seq)).toEqual([4]);
    expect(await listActivityAfter(99)).toEqual([]);
  });

  test("the ticker adds events while someone listens and stops after", async () => {
    vi.useFakeTimers();
    const got: ActivityEvent[] = [];
    const a = subscribeActivity((e) => got.push(e));
    const b = subscribeActivity(() => {});
    vi.advanceTimersByTime(ACTIVITY_TICK_MS * 2);
    expect(got.map((e) => e.seq)).toEqual([5, 6]);
    expect((await listActivity())[0]?.seq).toBe(6);
    a();
    expect(vi.getTimerCount()).toBe(1);
    b();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(ACTIVITY_TICK_MS);
    expect(got).toHaveLength(2);
  });
});
