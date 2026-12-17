/**
 * @file activity.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests fetchActivity: it passes the signal through and fails on a bad status.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { fetchActivity } from "@/lib/query/activity";

afterEach(() => vi.unstubAllGlobals());

describe("fetchActivity", () => {
  test("returns the items and passes the signal", async () => {
    const fetch = vi.fn(async () => Response.json({ items: [] }));
    vi.stubGlobal("fetch", fetch);
    const signal = new AbortController().signal;
    expect(await fetchActivity(signal)).toEqual([]);
    expect(fetch).toHaveBeenCalledWith("/api/activity", { signal });
  });

  test("throws on a failed response", async () => {
    vi.stubGlobal("fetch", async () => new Response(null, { status: 503 }));
    await expect(fetchActivity(new AbortController().signal)).rejects.toThrow("503");
  });
});
