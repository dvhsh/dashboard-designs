/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description POST /api/client-error: browser crash reports.
 * @whererun [SERVER]
 */

import { clientErrorRoute } from "@/lib/observability/routes";

/** See clientErrorRoute. */
export const POST = clientErrorRoute();
