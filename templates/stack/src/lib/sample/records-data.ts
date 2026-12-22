/**
 * @file records-data.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sample records for the records list. A data tier replaces listRecords with a database query that takes the same ListQuery and AbortSignal (SKILL.md shows Postgres, Mongo and D1).
 * @whererun [SERVER]
 */

import { foldContainsWords } from "@/lib/command/fold";
import {
  type Cursor,
  type CursorPage,
  decodeCursor,
  encodeCursor,
  type ListQuery,
  type OffsetPage,
} from "@/lib/data-views/paging";
import { dayAfterIso } from "@/lib/dates/calendar-date";
import type { SampleRecord } from "@/lib/query/records";
import { RECORD_KINDS } from "@/lib/sample/record-schema";

export { RECORD_SORTS, type SampleRecord } from "@/lib/query/records";

const KINDS = RECORD_KINDS;
const START = Date.UTC(2026, 0, 1);
const HOUR = 3_600_000;

/** 2,000 rows. Amounts repeat every 50 rows, so sorting by amount has ties. */
const seed = (): SampleRecord[] =>
  Array.from({ length: 2000 }, (_, i) => ({
    id: `rec-${String(i).padStart(4, "0")}`,
    title: `${KINDS[i % KINDS.length]} record ${i}`,
    kind: KINDS[i % KINDS.length],
    amount: ((i * 37) % 50) * 10,
    createdAt: new Date(START + i * HOUR).toISOString(),
  }));

// Held in memory per server process. On Workers each isolate has its own copy, so a deleted row
// can come back on another request: fine for a sample, never for real data (a data tier deletes
// in its database; dashboard-feedback's SKILL.md has the queries).
let ROWS = seed();

/** The most rows the sample keeps, so repeated imports cannot grow a server's memory without end. */
const MAX_ROWS = 20_000;

/**
 * Adds sample records with fresh ids.
 * @param rows Records without ids.
 * @returns The added records.
 */
export const addRecords = (rows: Omit<SampleRecord, "id">[]): SampleRecord[] => {
  const added = rows.map((row) => ({ ...row, id: `imp-${crypto.randomUUID()}` }));
  ROWS = [...ROWS, ...added].slice(-MAX_ROWS);
  return added;
};

/**
 * Delete one sample record.
 * @returns False when no record has that id.
 */
export const deleteRecord = (id: string): boolean => {
  const before = ROWS.length;
  ROWS = ROWS.filter((r) => r.id !== id);
  return ROWS.length < before;
};

/** Restore all 2,000 sample records. */
export const resetRecords = (): void => {
  ROWS = seed();
};

const sortValue = (row: SampleRecord, sort: string): string | number =>
  sort === "amount" ? row.amount : sort === "title" ? row.title : row.createdAt;

/** A row's place in the list. Every sample row has a sort value, so it is never null. */
type Key = Cursor & { v: string | number };

/** Compares by sort value, then id, both in `dir`: a total order, so keyset pages never skip ties. */
const compareKey = (a: Key, b: Key, dir: ListQuery["dir"]): number => {
  const order = a.v < b.v ? -1 : a.v > b.v ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  return dir === "asc" ? order : -order;
};

const keyOf = (row: SampleRecord, sort: string): Key => ({
  v: sortValue(row, sort),
  id: row.id,
});

const matching = (query: ListQuery, signal: AbortSignal): SampleRecord[] => {
  signal.throwIfAborted();
  const needle = query.q.trim();
  // createdAt is ISO in UTC, so comparing strings compares instants; the end day is inclusive.
  const from = query.createdFrom ? `${query.createdFrom}T00:00:00.000Z` : "";
  const before = query.createdTo ? `${dayAfterIso(query.createdTo)}T00:00:00.000Z` : "";
  const rows = ROWS.filter(
    (r) =>
      (!needle || foldContainsWords(r.title, needle)) &&
      (!from || r.createdAt >= from) &&
      (!before || r.createdAt < before),
  );
  return rows.sort((a, b) => compareKey(keyOf(a, query.sort), keyOf(b, query.sort), query.dir));
};

/**
 * One offset page. A page past the end is clamped to the last page.
 * @param signal Stops the read: throws `signal.reason` once aborted.
 */
export const listRecords = (query: ListQuery, signal: AbortSignal): OffsetPage<SampleRecord> => {
  const rows = matching(query, signal);
  const last = Math.max(1, Math.ceil(rows.length / query.size));
  const page = Math.min(query.page, last);
  const from = (page - 1) * query.size;
  return { rows: rows.slice(from, from + query.size), total: rows.length, page, size: query.size };
};

/**
 * One keyset page: after `cursor`, or before `before`. A bad cursor reads the first page.
 * @param signal Stops the read: throws `signal.reason` once aborted.
 */
export const listRecordsByCursor = (
  query: ListQuery,
  signal: AbortSignal,
): CursorPage<SampleRecord> => {
  const rows = matching(query, signal);
  // A cursor whose value is the wrong type for this sort is crafted or stale: read the first page.
  const fits = (c: Cursor | null): Key | null =>
    c && c.v !== null && typeof c.v === (query.sort === "amount" ? "number" : "string")
      ? { v: c.v, id: c.id }
      : null;
  const after = fits(decodeCursor(query.cursor));
  const before = after ? null : fits(decodeCursor(query.before));
  let start = 0;
  if (after) start = rows.findIndex((r) => compareKey(keyOf(r, query.sort), after, query.dir) > 0);
  else if (before) {
    const end = rows.findIndex((r) => compareKey(keyOf(r, query.sort), before, query.dir) >= 0);
    start = Math.max(0, (end === -1 ? rows.length : end) - query.size);
  }
  if (start === -1) start = rows.length;
  const page = rows.slice(start, start + query.size);
  const firstRow = page[0];
  const lastRow = page.at(-1);
  return {
    rows: page,
    nextCursor:
      lastRow && start + query.size < rows.length ? encodeCursor(keyOf(lastRow, query.sort)) : null,
    prevCursor: firstRow && start > 0 ? encodeCursor(keyOf(firstRow, query.sort)) : null,
  };
};
