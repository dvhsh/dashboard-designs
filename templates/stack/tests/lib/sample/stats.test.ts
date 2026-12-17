/**
 * @file stats.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tests getStats sets a cache lifetime, so the overview serves cached stats.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";

const cacheLife = vi.fn();
vi.mock("next/cache", () => ({ cacheLife }));

describe("getStats", () => {
  test("caches for minutes", async () => {
    const { getStats } = await import("@/lib/sample/stats");
    expect(await getStats()).toHaveLength(3);
    expect(cacheLife).toHaveBeenCalledWith("minutes");
  });
});
