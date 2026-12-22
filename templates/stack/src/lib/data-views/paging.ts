/**
 * @file paging.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The list paging contract: parse a list query from the URL (bad values fall back to defaults) and encode keyset cursors.
 * @whererun [SHARED]
 */

import { PAGE_SIZE, PAGE_SIZES } from "@/constants/data-views";
import { parseIsoDate, toIsoDate } from "@/lib/dates/calendar-date";

/** Sort direction. */
export type SortDir = "asc" | "desc";

/** One list request, parsed from the URL. `page` is for offset lists, `cursor`/`before` for keyset lists. */
export type ListQuery = {
  q: string;
  sort: string;
  dir: SortDir;
  size: number;
  page: number;
  cursor?: string;
  before?: string;
  /** Created on or after this day, `YYYY-MM-DD`, UTC. */
  createdFrom?: string;
  /** Created on or before this day, `YYYY-MM-DD`, UTC: the whole day counts. */
  createdTo?: string;
};

/** One page of an offset list, with the total for a numbered pager. */
export type OffsetPage<T> = { rows: T[]; total: number; page: number; size: number };

/** One page of a keyset list; a null cursor means there is no page that way. */
export type CursorPage<T> = { rows: T[]; nextCursor: string | null; prevCursor: string | null };

/** Where a keyset page starts: the sort value (null when the row has none) and id of the row next to it. */
export type Cursor = { v: string | number | null; id: string };

type Raw = URLSearchParams | Record<string, string | string[] | undefined>;

const first = (raw: Raw, key: string): string | undefined => {
  if (raw instanceof URLSearchParams) return raw.get(key) ?? undefined;
  const v = raw[key];
  return Array.isArray(v) ? v[0] : v;
};

// Plain checks, not zod: the records table parses its query in the browser, and zod there costs
// about 30 KB gz of first load. Number() matches what z.coerce.number() did.
const toInt = (v: string | undefined): number | undefined => {
  const n = v === undefined ? Number.NaN : Number(v);
  return Number.isInteger(n) ? n : undefined;
};
const toPage = (v: string | undefined): number | undefined => {
  const n = toInt(v);
  return n !== undefined && n >= 1 ? n : undefined;
};
const toSize = (v: string | undefined): number | undefined => {
  const n = toInt(v);
  return n !== undefined && (PAGE_SIZES as readonly number[]).includes(n) ? n : undefined;
};
const toDir = (v: string | undefined): SortDir | undefined =>
  v === "asc" || v === "desc" ? v : undefined;

/**
 * Reads a list query from search params. Every bad value falls back to its default, so a
 * hand-edited or stale link still opens a working page.
 * @param raw URLSearchParams or Next's `searchParams` object.
 * @param opts Allowed sort keys and the defaults.
 */
export const parseListQuery = (
  raw: Raw,
  opts: { sorts: readonly string[]; defaultSort: string; defaultDir?: SortDir },
): ListQuery => {
  const sort = first(raw, "sort");
  const query: ListQuery = {
    q: (first(raw, "q") ?? "").trim(),
    sort: sort && opts.sorts.includes(sort) ? sort : opts.defaultSort,
    dir: toDir(first(raw, "dir")) ?? opts.defaultDir ?? "asc",
    size: toSize(first(raw, "size")) ?? PAGE_SIZE,
    page: toPage(first(raw, "page")) ?? 1,
  };
  const cursor = first(raw, "cursor");
  const before = first(raw, "before");
  if (cursor) query.cursor = cursor;
  if (before) query.before = before;
  // Each end is dropped on its own when it is not a real day; a reversed pair drops both.
  const from = parseIsoDate(first(raw, "createdFrom"));
  const to = parseIsoDate(first(raw, "createdTo"));
  if (!(from && to && to.compare(from) < 0)) {
    if (from) query.createdFrom = toIsoDate(from);
    if (to) query.createdTo = toIsoDate(to);
  }
  return query;
};

/** A decoded cursor's shape, checked by hand for the same reason as above. */
const toCursor = (x: unknown): Cursor | null => {
  if (typeof x !== "object" || x === null) return null;
  const { v, id } = x as Record<string, unknown>;
  if (typeof id !== "string") return null;
  if (v !== null && typeof v !== "string" && typeof v !== "number") return null;
  return { v, id };
};

/** Encodes a keyset cursor as URL-safe base64 JSON. */
export const encodeCursor = (c: Cursor): string =>
  btoa(encodeURIComponent(JSON.stringify(c)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");

/** Decodes a cursor; anything malformed is null, which callers treat as the first page. */
export const decodeCursor = (s: string | undefined): Cursor | null => {
  if (!s) return null;
  try {
    const json = decodeURIComponent(atob(s.replaceAll("-", "+").replaceAll("_", "/")));
    return toCursor(JSON.parse(json));
  } catch {
    return null;
  }
};
