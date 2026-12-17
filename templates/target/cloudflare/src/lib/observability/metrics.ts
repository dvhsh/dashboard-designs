/**
 * @file metrics.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Analytics Engine metrics sink: one data point per request, error or vitals batch.
 * @whererun [SERVER]
 */

import { maybeBindings } from "@/lib/cloudflare/env";
import type { Metrics, ReportLevel } from "@/lib/observability/types";

/** One Analytics Engine data point. Field order is the query contract in lib/analytics/query.ts. */
export type DataPoint = { indexes: string[]; blobs: string[]; doubles: number[] };

/** The part of an Analytics Engine dataset binding this sink uses. */
export type DatasetLike = { writeDataPoint: (point: DataPoint) => void };

/** Metrics on Cloudflare, plus web vitals counts. */
export type AnalyticsMetrics = Metrics & {
  recordVitals: (pathname: string, count: number) => void;
};

/**
 * Metrics written to Analytics Engine. Layout:
 * - request: blobs [kind, route, method, status class], doubles [seconds, status], index route
 * - error: blobs [kind, level], doubles [1], index "error"
 * - vitals: blobs [kind, pathname], doubles [count], index "vitals"
 * A missing binding or a failing write is dropped: metrics never break a request.
 * @param dataset The METRICS binding, resolved per call.
 */
export const analyticsMetrics = (dataset: () => DatasetLike | undefined): AnalyticsMetrics => {
  const write = (point: DataPoint) => {
    try {
      dataset()?.writeDataPoint(point);
    } catch {
      // Dropped on purpose.
    }
  };
  return {
    recordRequest: (route, method, status, seconds) =>
      write({
        indexes: [route],
        blobs: ["request", route, method, `${Math.floor(status / 100)}xx`],
        doubles: [seconds, status],
      }),
    recordError: (level: ReportLevel) =>
      write({ indexes: ["error"], blobs: ["error", level], doubles: [1] }),
    recordVitals: (pathname, count) =>
      write({ indexes: ["vitals"], blobs: ["vitals", pathname], doubles: [count] }),
  };
};

/** The app's metrics: the METRICS binding of the current request. */
export const metrics: AnalyticsMetrics = analyticsMetrics(() => maybeBindings()?.METRICS);
