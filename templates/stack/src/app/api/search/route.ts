/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description GET /api/search?q=: sample search for the overview. Passes the request's signal
 *   to the search, so a request the browser cancels stops its work.
 * @whererun [SERVER]
 */

import { searchSample } from "@/lib/sample/search-data";

/** Status for a request the client closed before the answer (nginx's convention). */
const CLIENT_CLOSED = 499;

/** Matching items, or 499 when the browser already cancelled the request. */
export const GET = (request: Request): Response => {
  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (request.signal.aborted) return new Response(null, { status: CLIENT_CLOSED });
  const items = q ? searchSample(q, request.signal) : [];
  return Response.json({ items }, { headers: { "Cache-Control": "no-store" } });
};
