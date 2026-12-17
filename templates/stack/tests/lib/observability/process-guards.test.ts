/**
 * @file process-guards.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Process guards report at the right level and never exit.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { installProcessGuards } from "@/lib/observability/process-guards";

describe("installProcessGuards", () => {
  test("one report-only listener per event", () => {
    const handlers = new Map<string, (value: unknown) => void>();
    const proc = {
      on: (event: string, fn: (value: unknown) => void) => {
        handlers.set(event, fn);
        return proc;
      },
    };
    const report = vi.fn();
    const exit = vi.spyOn(process, "exit").mockImplementation(() => undefined as never);
    installProcessGuards(report, proc as unknown as Pick<NodeJS.Process, "on">);
    expect([...handlers.keys()].sort()).toEqual(["uncaughtException", "unhandledRejection"]);
    const boom = new Error("boom");
    handlers.get("uncaughtException")?.(boom);
    handlers.get("unhandledRejection")?.("nope");
    expect(report).toHaveBeenCalledWith("fatal", boom, { kind: "uncaughtException" });
    expect(report).toHaveBeenCalledWith("error", "nope", { kind: "unhandledRejection" });
    expect(exit).not.toHaveBeenCalled();
    exit.mockRestore();
  });

  test("does nothing where process.on is missing (Workers)", () => {
    const report = vi.fn();
    expect(() =>
      installProcessGuards(report, {} as unknown as Pick<NodeJS.Process, "on">),
    ).not.toThrow();
  });
});
