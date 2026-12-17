/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description GET /api/ready: database and cache readiness.
 * @whererun [SERVER]
 */

import { readyRoute } from "@/lib/observability/routes";

/** See readyRoute. */
export const GET = readyRoute();
