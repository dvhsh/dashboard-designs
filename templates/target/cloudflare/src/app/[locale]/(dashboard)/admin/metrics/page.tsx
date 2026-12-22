/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description /admin/metrics: requests, error rate and p95 latency for the last day, from Analytics Engine.
 * @whererun [SERVER]
 */

import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { LineChart } from "@/components/shared/charts/line-chart";
import { titled } from "@/i18n/metadata";
import { loadMetrics, type Point } from "@/lib/analytics/query";
import { can } from "@/lib/auth/permissions";
import { requirePageUser } from "@/lib/auth/session";
import type { ChartSpec } from "@/lib/charts/series";

export const generateMetadata = titled("admin.metrics.title");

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
  const t = await getTranslations("admin");
  const actor = await requirePageUser("/admin/metrics");
  if (!can(actor, "metrics:read")) notFound();
  const metrics = await loadMetrics();
  return (
    <main id="main" className="mx-auto flex max-w-3xl flex-col gap-5 p-5">
      <h1 className="text-xl font-semibold">{t("metrics.heading")}</h1>
      {metrics.ok ? (
        <>
          <LineChart
            title={t("metrics.requests")}
            data={rows(metrics.requests)}
            labels={{ value: t("metrics.requestsSeries") }}
            {...HOURLY}
            format="number"
          />
          <LineChart
            title={t("metrics.errorRate")}
            data={rows(metrics.errorRate)}
            labels={{ value: t("metrics.errorRateSeries") }}
            {...HOURLY}
            format="percent"
          />
          <LineChart
            title={t("metrics.p95")}
            data={rows(metrics.p95, 1000)}
            labels={{ value: t("metrics.p95Series") }}
            {...HOURLY}
            format="duration"
          />
        </>
      ) : (
        <p className="text-muted-fg">{t("errors.metricsUnavailable")}</p>
      )}
    </main>
  );
};

export default MetricsPage;
