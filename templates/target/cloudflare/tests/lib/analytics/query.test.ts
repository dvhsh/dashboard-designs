/**
 * @file query.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Analytics Engine SQL API: request shape, failures, fixed queries and the metrics summary.
 * @whererun [SERVER]
 */

import { describe, expect, test, vi } from "vitest";
import { METRICS_DATASET } from "@/constants/analytics";
import {
  type AnalyticsDeps,
  errorRateSql,
  latencyP95Sql,
  loadMetrics,
  queryAnalytics,
  requestSeriesSql,
} from "@/lib/analytics/query";

const ok = (data: unknown[]) => new Response(JSON.stringify({ data, meta: [], rows: data.length }));

const deps = (fetcher: AnalyticsDeps["fetch"]): AnalyticsDeps => ({
  fetch: fetcher,
  accountId: "acc1",
  token: "tok",
});

describe("queryAnalytics", () => {
  test("posts the SQL with a bearer token to the account's endpoint", async () => {
    const fetcher = vi.fn(async () => ok([{ n: 1 }]));
    expect(await queryAnalytics("SELECT 1", deps(fetcher))).toEqual([{ n: 1 }]);
    expect(fetcher).toHaveBeenCalledWith(
      "https://api.cloudflare.com/client/v4/accounts/acc1/analytics_engine/sql",
      expect.objectContaining({
        method: "POST",
        body: "SELECT 1 FORMAT JSON",
        headers: { authorization: "Bearer tok" },
      }),
    );
  });

  test("a non-2xx answer is UNAVAILABLE", async () => {
    await expect(
      queryAnalytics(
        "SELECT 1",
        deps(async () => new Response("no", { status: 500 })),
      ),
    ).rejects.toMatchObject({ code: "UNAVAILABLE" });
  });

  test("a body that is not JSON, or has no data, is UNAVAILABLE", async () => {
    await expect(
      queryAnalytics(
        "SELECT 1",
        deps(async () => new Response("<html>")),
      ),
    ).rejects.toMatchObject({ code: "UNAVAILABLE" });
    await expect(
      queryAnalytics(
        "SELECT 1",
        deps(async () => new Response("{}")),
      ),
    ).rejects.toMatchObject({ code: "UNAVAILABLE" });
  });

  test("missing account id or token is UNAVAILABLE without a call", async () => {
    const fetcher = vi.fn(async () => ok([]));
    await expect(
      queryAnalytics("SELECT 1", { fetch: fetcher, accountId: undefined, token: "t" }),
    ).rejects.toMatchObject({ code: "UNAVAILABLE" });
    expect(fetcher).not.toHaveBeenCalled();
  });
});

describe("fixed queries", () => {
  test("read the app's dataset over the last day and take no input", () => {
    for (const sql of [requestSeriesSql, errorRateSql, latencyP95Sql]) {
      expect(sql).toContain(`FROM ${METRICS_DATASET}`);
      expect(sql).toContain("INTERVAL '1' DAY");
      expect(sql).toContain("_sample_interval");
    }
    expect(METRICS_DATASET).toMatch(/^[A-Za-z0-9_]+$/);
  });
});

describe("loadMetrics", () => {
  test("returns numbers per hour from the three queries", async () => {
    const fetcher = vi.fn(async (_url: string, init?: RequestInit) => {
      const sql = String(init?.body);
      if (sql.includes("requests")) return ok([{ t: "2026-12-17 01:00:00", requests: "5" }]);
      if (sql.includes("rate")) return ok([{ t: "2026-12-17 01:00:00", rate: "0.2" }]);
      return ok([{ t: "2026-12-17 01:00:00", p95: "0.31" }]);
    });
    expect(await loadMetrics(deps(fetcher))).toEqual({
      ok: true,
      requests: [{ t: "2026-12-17 01:00:00", value: 5 }],
      errorRate: [{ t: "2026-12-17 01:00:00", value: 0.2 }],
      p95: [{ t: "2026-12-17 01:00:00", value: 0.31 }],
    });
  });

  test("a value that is not a finite number is dropped, not drawn as 0", async () => {
    const fetcher = vi.fn(async (_url: string, init?: RequestInit) => {
      const sql = String(init?.body);
      if (sql.includes("requests"))
        return ok([
          { t: "a", requests: "nan" },
          { t: "b", requests: null },
          { t: "c", requests: "inf" },
          { t: "d", requests: "3" },
        ]);
      if (sql.includes("rate")) return ok([{ t: "a", rate: "" }]);
      return ok([{ t: "a", p95: { x: 1 } }]);
    });
    expect(await loadMetrics(deps(fetcher))).toEqual({
      ok: true,
      requests: [{ t: "d", value: 3 }],
      errorRate: [],
      p95: [],
    });
  });

  test("a failing query gives ok: false and reports at warn", async () => {
    const report = vi.fn();
    const result = await loadMetrics({
      ...deps(async () => new Response("no", { status: 500 })),
      report,
    });
    expect(result).toEqual({ ok: false });
    expect(report).toHaveBeenCalledWith("warn", expect.anything(), { kind: "analytics" });
  });
});
