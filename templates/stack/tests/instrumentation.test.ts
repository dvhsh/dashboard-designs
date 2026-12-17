/**
 * @file instrumentation.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Boot hook: guards on Node only, request errors reported without headers or query.
 * @whererun [SERVER]
 */

import { afterEach, describe, expect, test, vi } from "vitest";

const report = vi.hoisted(() => vi.fn());
vi.mock("@/lib/observability/report-error", () => ({ reportError: report }));
const guards = vi.hoisted(() => vi.fn());
vi.mock("@/lib/observability/process-guards", () => ({ installProcessGuards: guards }));

const { onRequestError, register } = await import("@/instrumentation");

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  report.mockReset();
  guards.mockReset();
});

describe("register", () => {
  test("installs the guards on the node runtime only", async () => {
    vi.stubEnv("NEXT_RUNTIME", "edge");
    await register();
    expect(guards).not.toHaveBeenCalled();
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    await register();
    expect(guards).toHaveBeenCalledTimes(1);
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
      // Inbound ids are untrusted by default (TRUST_REQUEST_ID).
      requestId: undefined,
      routePath: "/orgs/[id]",
      routeType: "render",
    });
  });
});
