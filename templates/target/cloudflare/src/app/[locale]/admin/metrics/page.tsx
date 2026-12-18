/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description /admin/metrics: requests, error rate and p95 latency for the last day, from Analytics Engine.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LineChart } from "@/components/shared/charts/line-chart";
import { loadMetrics, type Point } from "@/lib/analytics/query";
import { can } from "@/lib/auth/permissions";
import { requirePageUser } from "@/lib/auth/session";
import type { ChartSpec } from "@/lib/charts/series";

export const metadata: Metadata = { title: "Metrics" };

/** Analytics points as chart rows: `{ t, value }`, with `scale` applied (p95 arrives in seconds). */
const rows = (points: Point[], scale = 1) =>
  points.map((p) => ({ t: p.t, value: Number.isFinite(p.value) ? p.value * scale : null }));

/** Each metric is one hourly series named `value`. */
const HOURLY: Pick<ChartSpec, "xKey" | "xFormat" | "series"> = {
  xKey: "t",
  xFormat: "hour",
  series: ["value"],
};

/** Admin-only metrics for the last 24 hours. Users without metrics:read get a 404. */
const MetricsPage = async () => {
  const actor = await requirePageUser("/admin/metrics");
  if (!can(actor, "metrics:read")) notFound();
  const metrics = await loadMetrics();
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 p-5">
      <h1 className="text-xl font-semibold">Metrics, last 24 hours</h1>
      {metrics.ok ? (
        <>
          <LineChart
            title="Requests per hour"
            data={rows(metrics.requests)}
            labels={{ value: "Requests" }}
            {...HOURLY}
            format="number"
          />
          <LineChart
            title="Error rate (5xx)"
            data={rows(metrics.errorRate)}
            labels={{ value: "Error rate" }}
            {...HOURLY}
            format="percent"
          />
          <LineChart
            title="p95 latency"
            data={rows(metrics.p95, 1000)}
            labels={{ value: "p95" }}
            {...HOURLY}
            format="duration"
          />
        </>
      ) : (
        <p className="text-muted-fg">Metrics are unavailable right now.</p>
      )}
    </main>
  );
};

export default MetricsPage;
