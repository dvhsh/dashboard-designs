/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description POST /api/vitals: browser Core Web Vitals.
 * @whererun [SERVER]
 */

import { env } from "@/lib/env";
import { legalConfig } from "@/lib/legal/config";
import { mayMeasure } from "@/lib/legal/consent";
import { vitalsRoute } from "@/lib/observability/routes";

const record = vitalsRoute();

/** See vitalsRoute. In legal mode a beacon without analytics consent is dropped unread. */
export const POST = async (request: Request): Promise<Response> =>
  mayMeasure(legalConfig(env) !== null, request.headers.get("cookie"))
    ? record(request)
    : new Response(null, { status: 204 });
