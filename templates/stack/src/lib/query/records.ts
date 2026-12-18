/**
 * @file records.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Client side of the records list: its sort keys, the canonical query string and the fetch.
 * @whererun [SHARED]
 */

import { PAGE_SIZE } from "@/constants/data-views";
import type { ListQuery, OffsetPage, SortDir } from "@/lib/data-views/paging";

/** A sample record. A data tier replaces the sample with a table of its own. */
export type SampleRecord = {
  id: string;
  title: string;
  kind: string;
  amount: number;
  createdAt: string;
};

/** Keys the records list sorts by. */
export const RECORD_SORTS = ["createdAt", "title", "amount"] as const;

/** `parseListQuery` options for the records list: newest first. */
export const RECORDS_LIST: { sorts: readonly string[]; defaultSort: string; defaultDir: SortDir } =
  {
    sorts: RECORD_SORTS,
    defaultSort: "createdAt",
    defaultDir: "desc",
  };

/** The query string for `query`, leaving out every default so equal views share one URL. */
export const recordsSearch = (query: ListQuery): string => {
  const p = new URLSearchParams();
  if (query.q) p.set("q", query.q);
  if (query.sort !== RECORDS_LIST.defaultSort) p.set("sort", query.sort);
  if (query.dir !== RECORDS_LIST.defaultDir) p.set("dir", query.dir);
  if (query.size !== PAGE_SIZE) p.set("size", String(query.size));
  if (query.page > 1) p.set("page", String(query.page));
  if (query.createdFrom) p.set("createdFrom", query.createdFrom);
  if (query.createdTo) p.set("createdTo", query.createdTo);
  return p.toString();
};

/**
 * One page of records.
 * @param signal The query function's signal; aborting it cancels the request.
 */
export const fetchRecords = async (
  query: ListQuery,
  signal: AbortSignal,
): Promise<OffsetPage<SampleRecord>> => {
  const qs = recordsSearch(query);
  const res = await fetch(qs ? `/api/records?${qs}` : "/api/records", { signal });
  if (!res.ok) throw new Error(`records failed: ${res.status}`);
  return (await res.json()) as OffsetPage<SampleRecord>;
};

/** Delete one record on the server. Throws when the answer is not ok. */
export const deleteRecordRequest = async (id: string): Promise<void> => {
  const res = await fetch(`/api/records/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!res.ok) throw new Error(`Delete failed: ${res.status}`);
};

/** Restore every sample record. Throws when the answer is not ok. */
export const resetRecordsRequest = async (): Promise<void> => {
  const res = await fetch("/api/records/reset", { method: "POST" });
  if (!res.ok) throw new Error(`Reset failed: ${res.status}`);
};
