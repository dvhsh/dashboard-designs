/**
 * @file query.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Reads metrics back from Analytics Engine through its SQL API. Fixed queries only: no caller SQL.
 * @whererun [SERVER]
 */

import { METRICS_DATASET } from "@/constants/analytics";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { reportError } from "@/lib/observability/report-error";

/** Where queries go and who they run as. The token needs Account Analytics Read only. */
export type AnalyticsDeps = {
  fetch: (url: string, init?: RequestInit) => Promise<Response>;
  accountId: string | undefined;
  token: string | undefined;
  report?: typeof reportError;
};

const defaults = (): AnalyticsDeps => ({
  fetch: (url, init) => fetch(url, init),
  accountId: env.CF_ACCOUNT_ID,
  token: env.CF_ANALYTICS_TOKEN,
});

const unavailable = () => new AppError("UNAVAILABLE", "Metrics are unavailable right now.");

/**
 * Run one SQL statement and return its rows.
 * @param sql A statement built in this file. Never pass user input.
 * @param deps Fetcher and credentials; the app's by default.
 * @throws AppError UNAVAILABLE when credentials are missing or the API fails or answers oddly.
 */
export const queryAnalytics = async <T = Record<string, unknown>>(
  sql: string,
  deps: AnalyticsDeps = defaults(),
): Promise<T[]> => {
  if (!deps.accountId || !deps.token) throw unavailable();
  const res = await deps.fetch(
    `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(deps.accountId)}/analytics_engine/sql`,
    {
      method: "POST",
      body: `${sql} FORMAT JSON`,
      headers: { authorization: `Bearer ${deps.token}` },
    },
  );
  if (!res.ok) throw unavailable();
  const body = (await res.json().catch(() => {
    // A body that is not JSON is an API failure; the caller reports UNAVAILABLE.
    throw unavailable();
  })) as { data?: unknown } | null;
  if (!Array.isArray(body?.data)) throw unavailable();
  return body?.data as T[];
};

const DAY = "timestamp > NOW() - INTERVAL '1' DAY";
const HOUR = "toStartOfInterval(timestamp, INTERVAL '1' HOUR)";

/** Requests per hour over the last day, weighted by sampling. */
export const requestSeriesSql = `SELECT ${HOUR} AS t, SUM(_sample_interval) AS requests FROM ${METRICS_DATASET} WHERE blob1 = 'request' AND ${DAY} GROUP BY t ORDER BY t`;

/** Share of 5xx responses per hour over the last day. */
export const errorRateSql = `SELECT ${HOUR} AS t, SUM(IF(blob4 = '5xx', _sample_interval, 0)) / SUM(_sample_interval) AS rate FROM ${METRICS_DATASET} WHERE blob1 = 'request' AND ${DAY} GROUP BY t ORDER BY t`;

/** 95th percentile latency in seconds per hour over the last day. */
export const latencyP95Sql = `SELECT ${HOUR} AS t, quantileExactWeighted(0.95)(double1, _sample_interval) AS p95 FROM ${METRICS_DATASET} WHERE blob1 = 'request' AND ${DAY} GROUP BY t ORDER BY t`;

/** One point of a series. */
export type Point = { t: string; value: number };

/** What /admin/metrics shows. */
export type MetricsSummary =
  { ok: true; requests: Point[]; errorRate: Point[]; p95: Point[] } | { ok: false };

/** A number from the SQL API (it sends numbers as strings); NaN for anything else, "" and null too. */
const numeric = (value: unknown): number => {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") return Number(value);
  return Number.NaN;
};

/** One series; rows whose value is not a finite number are dropped, never drawn as 0. */
const series = async (sql: string, field: string, deps: AnalyticsDeps): Promise<Point[]> =>
  (await queryAnalytics<Record<string, unknown>>(sql, deps))
    .map((row) => ({ t: String(row.t), value: numeric(row[field]) }))
    .filter((point) => Number.isFinite(point.value));

/**
 * The three series for the metrics page. Any failure is reported at warn and gives `ok: false`.
 * @param deps Fetcher and credentials; the app's by default.
 */
export const loadMetrics = async (deps: AnalyticsDeps = defaults()): Promise<MetricsSummary> => {
  try {
    const [requests, errorRate, p95] = await Promise.all([
      series(requestSeriesSql, "requests", deps),
      series(errorRateSql, "rate", deps),
      series(latencyP95Sql, "p95", deps),
    ]);
    return { ok: true, requests, errorRate, p95 };
  } catch (error) {
    (deps.report ?? reportError)("warn", error, { kind: "analytics" });
    return { ok: false };
  }
};
