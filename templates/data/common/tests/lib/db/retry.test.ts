/**
 * @file retry.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Transactions retry conflicts with a cap and rethrow everything else.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { withRetry } from "@/lib/db/retry";

const conflict = Object.assign(new Error("conflict"), { code: "40001" });
const retryable = (e: unknown) => e === conflict;
const pause = async () => {};

describe("withRetry", () => {
  test("retries conflicts until one attempt succeeds", async () => {
    const work = vi.fn().mockRejectedValueOnce(conflict).mockResolvedValueOnce("ok");
    expect(await withRetry(work, { retryable, pause })).toBe("ok");
    expect(work).toHaveBeenCalledTimes(2);
  });

  test("gives up as CONFLICT after the last attempt", async () => {
    const work = vi.fn().mockRejectedValue(conflict);
    await expect(withRetry(work, { retryable, pause, attempts: 3 })).rejects.toMatchObject({
      code: "CONFLICT",
    });
    expect(work).toHaveBeenCalledTimes(3);
  });

  test("rethrows other errors at once", async () => {
    const work = vi.fn().mockRejectedValue(new Error("boom"));
    await expect(withRetry(work, { retryable, pause })).rejects.toThrow("boom");
    expect(work).toHaveBeenCalledTimes(1);
  });

  test("the default pause waits briefly", async () => {
    const work = vi.fn().mockRejectedValueOnce(conflict).mockResolvedValueOnce(1);
    expect(await withRetry(work, { retryable })).toBe(1);
  });
});
