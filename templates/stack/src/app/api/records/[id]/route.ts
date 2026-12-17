/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description DELETE one sample record: 204 when deleted, 404 when no record has the id.
 * @whererun [SERVER]
 */

import { deleteRecord } from "@/lib/sample/records-data";

/** Delete the record named in the path. */
export const DELETE = async (
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> => {
  const { id } = await params;
  return new Response(null, { status: deleteRecord(id) ? 204 : 404 });
};
