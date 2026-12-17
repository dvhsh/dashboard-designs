/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description GET /api/command-search?q=: record search for the command palette, grouped by record type. Passes the request's signal to every provider; 499 once the browser cancels.
 * @whererun [SERVER]
 */

import { runProviders } from "@/lib/command/providers";

/** Status for a request the client closed before the answer (nginx's convention). */
const CLIENT_CLOSED = 499;

/** Result groups for `q`, or 499 when the browser already cancelled the request. */
export const GET = async (request: Request): Promise<Response> => {
  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (request.signal.aborted) return new Response(null, { status: CLIENT_CLOSED });
  try {
    const groups = q ? await runProviders(q, request.signal) : [];
    return Response.json({ groups }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    // Cancelled mid-search: the browser has gone, so the status is only for logs.
    if (request.signal.aborted) return new Response(null, { status: CLIENT_CLOSED });
    throw error;
  }
};
