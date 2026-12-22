/**
 * @file report-error.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description reportError logs at the right level and never throws.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { reportError } from "@/lib/observability/report-error";
import type { Logger } from "@/lib/observability/types";

const fakeLog = () => ({ warn: vi.fn(), error: vi.fn(), fatal: vi.fn() }) as unknown as Logger;

describe("reportError", () => {
  test.each(["warn", "error", "fatal"] as const)("logs at %s with context", (level) => {
    const log = fakeLog();
    const err = new Error("x");
    reportError(level, err, { requestId: "r1" }, log);
    expect(log[level]).toHaveBeenCalledWith({ err, requestId: "r1" }, "x");
  });

  test("non-errors are logged by description", () => {
    const log = fakeLog();
    reportError("error", "plain text", undefined, log);
    expect(log.error).toHaveBeenCalledWith({ err: "plain text" }, "plain text");
  });

  test("never throws, even when the logger does", () => {
    const log = fakeLog();
    vi.mocked(log.error).mockImplementation(() => {
      throw new Error("sink down");
    });
    expect(() => reportError("error", new Error("x"), {}, log)).not.toThrow();
  });

  test("anything thrown gets a description, even what JSON cannot write", () => {
    const log = fakeLog();
    const said = (err: unknown) => {
      reportError("error", err, {}, log);
      return vi.mocked(log.error).mock.lastCall?.at(-1);
    };
    expect(said({ a: 1 })).toBe(`{"a":1}`);
    expect(said(undefined)).toBe("undefined");
    expect(said(BigInt(10))).toBe("10");
    expect(said(new RangeError())).toBe("RangeError");
  });
});
