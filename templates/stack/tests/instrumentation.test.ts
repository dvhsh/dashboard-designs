/**
 * @file instrumentation.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Boot hook: report-only process guards and request errors reported without headers or query.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";

const report = vi.hoisted(() => vi.fn());
vi.mock("@/lib/observability/report-error", () => ({ reportError: report }));

const { onRequestError, register } = await import("@/instrumentation");

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  report.mockReset();
});

describe("register", () => {
  test("adds one report-only guard per event on the node runtime", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    const on = vi.spyOn(process, "on").mockReturnValue(process);
    const exit = vi.spyOn(process, "exit").mockImplementation(() => undefined as never);
    await register();
    const handlers = Object.fromEntries(on.mock.calls.map(([event, fn]) => [event, fn]));
    expect(Object.keys(handlers).sort()).toEqual(["uncaughtException", "unhandledRejection"]);
    handlers.uncaughtException?.(new Error("boom"));
    handlers.unhandledRejection?.("nope");
    expect(report).toHaveBeenCalledWith("fatal", expect.any(Error), { kind: "uncaughtException" });
    expect(report).toHaveBeenCalledWith("error", "nope", { kind: "unhandledRejection" });
    expect(exit).not.toHaveBeenCalled();
  });

  test("adds no guards on the edge runtime", async () => {
    vi.stubEnv("NEXT_RUNTIME", "edge");
    const on = vi.spyOn(process, "on");
    await register();
    expect(on).not.toHaveBeenCalled();
  });
});

describe("onRequestError", () => {
  test("reports path without query, method, request id and route info", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    const err = new Error("render failed");
    await onRequestError(
      err,
      {
        path: "/orgs/1?token=abc",
        method: "GET",
        headers: { "x-request-id": "r1", cookie: "secret" },
      },
      {
        routerKind: "App Router",
        routePath: "/orgs/[id]",
        routeType: "render",
        renderSource: "react-server-components",
        revalidateReason: undefined,
      },
    );
    expect(report).toHaveBeenCalledWith("error", err, {
      path: "/orgs/1",
      method: "GET",
      requestId: "r1",
      routePath: "/orgs/[id]",
      routeType: "render",
    });
  });
});
