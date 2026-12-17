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

  test("each subscriber gets its own ticker and only its own events", async () => {
    vi.useFakeTimers();
    const a: ActivityEvent[] = [];
    const b: ActivityEvent[] = [];
    const stopA = subscribeActivity((e) => a.push(e));
    const stopB = subscribeActivity((e) => b.push(e));
    vi.advanceTimersByTime(ACTIVITY_TICK_MS);
    expect(a).toHaveLength(1);
    expect(b).toHaveLength(1);
    expect(a[0]?.seq).not.toBe(b[0]?.seq);
    expect(
      (await listActivity())
        .slice(0, 2)
        .map((e) => e.seq)
        .sort(),
    ).toEqual([a[0]?.seq, b[0]?.seq].sort());
    stopA();
    expect(vi.getTimerCount()).toBe(1);
    stopB();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(ACTIVITY_TICK_MS);
    expect(a).toHaveLength(1);
  });
});
