/**
 * @file metrics.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description In-process request and error metrics, rendered as Prometheus text. Counts are per process: scrape every instance.
 * @whererun [SERVER]
 */

import type { ReportLevel } from "@/lib/observability/report-error";

/** Latency histogram bucket bounds, in seconds. */
export const LATENCY_BUCKETS = [0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10] as const;

/** What routes and the error sink record, and what /api/metrics renders. */
export type Metrics = {
  /**
   * One finished request.
   * @param route The route's declared name, never the raw path (ids would explode the series).
   */
  recordRequest: (route: string, method: string, status: number, seconds: number) => void;
  recordError: (level: ReportLevel) => void;
  /** Prometheus text exposition format 0.0.4. */
  render: () => string;
};

type Histogram = { buckets: number[]; sum: number; count: number };

const escapeLabel = (value: string): string =>
  value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n");

const labels = (pairs: Record<string, string>): string =>
  `{${Object.entries(pairs)
    .map(([key, value]) => `${key}="${escapeLabel(value)}"`)
    .join(",")}}`;

/** A fresh, empty registry. */
export const createMetrics = (): Metrics => {
  const requests = new Map<string, { route: string; method: string; status: string; n: number }>();
  const latency = new Map<string, Histogram>();
  const errors = new Map<ReportLevel, number>();

  return {
    recordRequest: (route, method, status, seconds) => {
      const statusClass = `${Math.trunc(status / 100)}xx`;
      const key = JSON.stringify([route, method, statusClass]);
      const row = requests.get(key) ?? { route, method, status: statusClass, n: 0 };
      row.n += 1;
      requests.set(key, row);
      const h = latency.get(route) ?? { buckets: LATENCY_BUCKETS.map(() => 0), sum: 0, count: 0 };
      LATENCY_BUCKETS.forEach((bound, i) => {
        if (seconds <= bound) h.buckets[i] = (h.buckets[i] ?? 0) + 1;
      });
      h.sum += seconds;
      h.count += 1;
      latency.set(route, h);
    },
    recordError: (level) => {
      errors.set(level, (errors.get(level) ?? 0) + 1);
    },
    render: () => {
      const out = [
        "# HELP http_requests_total Finished requests by route, method and status class.",
        "# TYPE http_requests_total counter",
        ...[...requests.values()].map(
          (r) =>
            `http_requests_total${labels({ route: r.route, method: r.method, status: r.status })} ${r.n}`,
        ),
        "# HELP http_request_duration_seconds Request latency by route.",
        "# TYPE http_request_duration_seconds histogram",
        ...[...latency].flatMap(([route, h]) => [
          ...LATENCY_BUCKETS.map(
            (bound, i) =>
              `http_request_duration_seconds_bucket${labels({ route, le: String(bound) })} ${h.buckets[i]}`,
          ),
          `http_request_duration_seconds_bucket${labels({ route, le: "+Inf" })} ${h.count}`,
          `http_request_duration_seconds_sum${labels({ route })} ${Number(h.sum.toFixed(6))}`,
          `http_request_duration_seconds_count${labels({ route })} ${h.count}`,
        ]),
        "# HELP errors_total Errors reported through reportError, by level.",
        "# TYPE errors_total counter",
        ...[...errors].map(([level, n]) => `errors_total${labels({ level })} ${n}`),
      ];
      return `${out.join("\n")}\n`;
    },
  };
};

const store = globalThis as typeof globalThis & { __metrics?: Metrics };

store.__metrics ??= createMetrics();

/** The process's registry, kept across dev hot reloads. */
export const metrics: Metrics = store.__metrics;
