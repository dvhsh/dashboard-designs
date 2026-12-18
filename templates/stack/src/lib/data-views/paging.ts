/**
 * @file paging.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The list paging contract: parse a list query from the URL (bad values fall back to defaults) and encode keyset cursors.
 * @whererun [SHARED]
 */

import { z } from "zod";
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

/** Where a keyset page starts: the sort value and id of the row next to it. */
export type Cursor = { v: string | number; id: string };

type Raw = URLSearchParams | Record<string, string | string[] | undefined>;

const first = (raw: Raw, key: string): string | undefined => {
  if (raw instanceof URLSearchParams) return raw.get(key) ?? undefined;
  const v = raw[key];
  return Array.isArray(v) ? v[0] : v;
};

const pageSchema = z.coerce.number().int().min(1);
const sizeSchema = z.coerce
  .number()
  .int()
  .refine((n) => (PAGE_SIZES as readonly number[]).includes(n));
const dirSchema = z.enum(["asc", "desc"]);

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
    dir: dirSchema.safeParse(first(raw, "dir")).data ?? opts.defaultDir ?? "asc",
    size: sizeSchema.safeParse(first(raw, "size")).data ?? PAGE_SIZE,
    page: pageSchema.safeParse(first(raw, "page")).data ?? 1,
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

const cursorSchema = z.object({ v: z.union([z.string(), z.number()]), id: z.string() });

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
    return cursorSchema.safeParse(JSON.parse(json)).data ?? null;
  } catch {
    return null;
  }
};
