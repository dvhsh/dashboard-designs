/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description POST restores every sample record.
 * @whererun [SERVER]
 */

import { env } from "@/lib/env";
import { refuseCrossSite } from "@/lib/http/cross-site";
import { resetRecords } from "@/lib/sample/records-data";

/** Restore the sample records; 403 when another site sent the request. */
export const POST = async (request: Request): Promise<Response> => {
  const refused = refuseCrossSite(request, env.APP_URL);
  if (refused) return refused;
  resetRecords();
  return new Response(null, { status: 204 });
};
