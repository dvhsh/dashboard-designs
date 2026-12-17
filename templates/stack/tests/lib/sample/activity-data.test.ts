/**
 * @file activity-data.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests the sample activity store: archiving removes one event; an unknown id fails,
 *   which is what rolls the optimistic removal back.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { archiveActivity, listActivity } from "@/lib/sample/activity-data";

describe("sample activity", () => {
  test("archive removes the event; unknown ids throw", async () => {
    const before = await listActivity();
    await archiveActivity("e2");
    expect((await listActivity()).map((e) => e.id)).toEqual(
      before.map((e) => e.id).filter((id) => id !== "e2"),
    );
    await expect(archiveActivity("e2")).rejects.toThrow("no event e2");
  });
});
