/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description /admin/metrics: requests, error rate and p95 latency for the last day, from Analytics Engine.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MetricsChart } from "@/components/shared/metrics-chart";
import { loadMetrics } from "@/lib/analytics/query";
import { can } from "@/lib/auth/permissions";
import { requirePageUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Metrics" };

const count = (v: number) => Math.round(v).toLocaleString("en-US");
const percent = (v: number) => `${(v * 100).toFixed(1)}%`;
const seconds = (v: number) => `${(v * 1000).toFixed(0)} ms`;

/** Admin-only metrics for the last 24 hours. Users without metrics:read get a 404. */
const MetricsPage = async () => {
  const actor = await requirePageUser("/admin/metrics");
  if (!can(actor, "metrics:read")) notFound();
  const metrics = await loadMetrics();
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 p-6">
      <h1 className="text-xl font-semibold">Metrics, last 24 hours</h1>
      {metrics.ok ? (
        <>
          <MetricsChart title="Requests per hour" points={metrics.requests} format={count} />
          <MetricsChart title="Error rate (5xx)" points={metrics.errorRate} format={percent} />
          <MetricsChart title="p95 latency" points={metrics.p95} format={seconds} />
        </>
      ) : (
        <p className="text-muted-foreground">Metrics are unavailable right now.</p>
      )}
    </main>
  );
};

export default MetricsPage;
