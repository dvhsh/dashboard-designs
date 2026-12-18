/**
 * @file route.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The records list as a CSV download: the URL's own search, filters and sort, every page, streamed.
 * @whererun [SERVER]
 */

import { csvStream } from "@/lib/csv/write";
import { parseListQuery } from "@/lib/data-views/paging";
import { RECORDS_LIST, type SampleRecord } from "@/lib/query/records";
import { listRecordsByCursor } from "@/lib/sample/records-data";

/** Columns of the export, in order. Headers are field names, so the file imports back. */
const COLUMNS = [
  { key: "title", header: "title" },
  { key: "kind", header: "kind" },
  { key: "amount", header: "amount" },
  { key: "createdAt", header: "createdAt" },
] as const;

/** Rows read per page while streaming. */
const PAGE = 500;

/** The most rows one export holds. */
const MAX_EXPORT_ROWS = 10_000;

/** Every row of the query, page by page, up to the cap, read only as the stream pulls. */
const allRows = (search: URLSearchParams, signal: AbortSignal): AsyncIterable<SampleRecord> => ({
  [Symbol.asyncIterator]: () => {
    const base = {
      ...parseListQuery(search, RECORDS_LIST),
      size: PAGE,
      page: 1,
      before: undefined,
    };
    let buffer: SampleRecord[] = [];
    let cursor: string | undefined;
    let more = true;
    let sent = 0;
    return {
      next: async (): Promise<IteratorResult<SampleRecord>> => {
        if (buffer.length === 0 && more && sent < MAX_EXPORT_ROWS) {
          const page = listRecordsByCursor({ ...base, cursor }, signal);
          buffer = page.rows;
          more = page.nextCursor !== null;
          cursor = page.nextCursor ?? undefined;
        }
        const row = sent < MAX_EXPORT_ROWS ? buffer.shift() : undefined;
        if (!row) return { done: true, value: undefined };
        sent++;
        return { done: false, value: row };
      },
    };
  },
});

/** Streams the CSV. */
export const GET = async (request: Request): Promise<Response> => {
  const day = new Date().toISOString().slice(0, 10);
  return new Response(
    csvStream(COLUMNS, allRows(new URL(request.url).searchParams, request.signal)),
    {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="records-${day}.csv"`,
        "cache-control": "no-store",
      },
    },
  );
};
