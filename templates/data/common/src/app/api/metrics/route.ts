/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description GET /api/metrics: Prometheus text for API keys with metrics:read.
 * @whererun [SERVER]
 */

import { metricsRoute } from "@/lib/observability/routes";

/** See metricsRoute. */
export const GET = metricsRoute();
