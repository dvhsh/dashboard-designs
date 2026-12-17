/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description POST restores every sample record.
 * @whererun [SERVER]
 */

import { resetRecords } from "@/lib/sample/records-data";

/** Restore the sample records. */
export const POST = async (): Promise<Response> => {
  resetRecords();
  return new Response(null, { status: 204 });
};
