/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description GET one page of records. Bad params fall back to defaults; a cancelled request is 499.
 * @whererun [SERVER]
 */

import { parseListQuery } from "@/lib/data-views/paging";
import { RECORDS_LIST } from "@/lib/query/records";
import { listRecords } from "@/lib/sample/records-data";

/** Status for a request the client closed before the answer (nginx's convention). */
const CLIENT_CLOSED = 499;

/** One page of records for the URL's list query. */
export const GET = async (request: Request): Promise<Response> => {
  if (request.signal.aborted) return new Response(null, { status: CLIENT_CLOSED });
  const query = parseListQuery(new URL(request.url).searchParams, RECORDS_LIST);
  try {
    return Response.json(listRecords(query, request.signal), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: CLIENT_CLOSED });
    throw error;
  }
};
