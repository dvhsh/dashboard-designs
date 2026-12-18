/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description DELETE one sample record: 204 when deleted, 404 when no record has the id.
 * @whererun [SERVER]
 */

import { env } from "@/lib/env";
import { refuseCrossSite } from "@/lib/http/cross-site";
import { deleteRecord } from "@/lib/sample/records-data";

/** Delete the record named in the path; 403 when another site sent the request. */
export const DELETE = async (
  request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> => {
  const refused = refuseCrossSite(request, env.APP_URL);
  if (refused) return refused;
  const { id } = await params;
  return new Response(null, { status: deleteRecord(id) ? 204 : 404 });
};
