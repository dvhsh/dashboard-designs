/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description POST /api/vitals: browser Core Web Vitals.
 * @whererun [SERVER]
 */

import { vitalsRoute } from "@/lib/observability/routes";

/** See vitalsRoute. */
export const POST = vitalsRoute();
