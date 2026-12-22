/**
 * @file list.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description What every adapter's findPage and findCursorPage share: checked options, the page clamp and the cursors.
 * @whererun [SERVER]
 */

import { MAX_PAGE_SIZE, PAGE_SIZE } from "@/constants/data-views";
import { type Cursor, type CursorPage, decodeCursor, encodeCursor } from "@/lib/data-views/paging";
import {
  assertField,
  type CursorPageOptions,
  cleanWhere,
  type Doc,
  type ListOptions,
  type Scalar,
} from "@/lib/db/types";
import { AppError } from "@/lib/errors";

/** Longest search text used; the rest is ignored. */
export const SEARCH_MAX = 200;

/** One end of a range: `gte` from it, `lt` up to but not including it. */
export type Bound = { field: string; op: "gte" | "lt"; value: string | number };

/** List options once checked: every name is a plain field, every value a scalar. */
export type CleanList = {
  where: Record<string, Scalar>;
  /** Null when there is nothing to search for. */
  search: { text: string; fields: string[] } | null;
  bounds: Bound[];
  /** `id` when no field was given. */
  sortBy: string;
  desc: boolean;
  size: number;
};

/**
 * Check list options that may come from a URL. Names go into queries as identifiers, so only
 * plain ones pass; values stay parameters.
 * @param options Untrusted options.
 * @throws AppError VALIDATION on a bad field name or value.
 */
export const cleanList = <T extends Doc>(options: ListOptions<T>): CleanList => {
  const text = (options.search?.text ?? "").replaceAll("\0", "").trim().slice(0, SEARCH_MAX);
  const fields = (options.search?.fields ?? []).map(assertField);
  if (text && fields.length === 0) throw new AppError("VALIDATION", "Search needs a field");
  const bounds = Object.entries(options.range ?? {}).flatMap(([key, range]) =>
    (["gte", "lt"] as const).flatMap((op): Bound[] => {
      const value: unknown = (range as Partial<Record<"gte" | "lt", unknown>> | undefined)?.[op];
      if (value === undefined) return [];
      if (typeof value !== "string" && typeof value !== "number")
        throw new AppError("VALIDATION", `Range on ${key} must be a string or number`);
      return [{ field: assertField(key), op, value }];
    }),
  );
  return {
    where: cleanWhere(options.where),
    search: text ? { text, fields } : null,
    bounds,
    sortBy: assertField(options.sortBy ?? "id"),
    desc: options.order === "desc",
    size: Math.min(MAX_PAGE_SIZE, Math.max(1, Math.trunc(options.limit ?? PAGE_SIZE))),
  };
};

/**
 * The page to read: the one asked for, or the last one when it is past the end.
 * @param asked Page number from 1.
 * @param total Matching rows.
 * @param size Rows per page.
 */
export const clampPage = (asked: number | undefined, total: number, size: number): number =>
  Math.min(Math.max(1, Math.trunc(asked ?? 1)), Math.max(1, Math.ceil(total / size)));

/** Where a cursor page starts and which way it is read. */
export type Seek = { from: Cursor | null; back: boolean };

/** Postgres cannot store NUL or half a surrogate pair, so no real row holds one. */
const storable = (value: string): boolean => !value.includes("\0") && !/\p{Surrogate}/u.test(value);

/**
 * Read the cursors of a request. A bad or missing one means the first page.
 * @param options `after` for the next page, `before` for the previous one; `after` wins.
 */
export const seekOf = ({
  after,
  before,
}: Pick<CursorPageOptions<Doc>, "after" | "before">): Seek => {
  const from = decodeCursor(after ?? before);
  if (!from || !storable(from.id) || (typeof from.v === "string" && !storable(from.v)))
    return { from: null, back: false };
  return { from, back: after === undefined };
};

const cursorOf = (row: Doc | undefined, sortBy: string): string | null => {
  if (!row) return null;
  const v = row[sortBy] ?? null;
  if (v !== null && typeof v !== "string" && typeof v !== "number")
    throw new AppError("VALIDATION", `Cannot page by ${sortBy}: it holds no string or number`);
  return encodeCursor({ v, id: row.id });
};

/**
 * Turn the rows an adapter read into a page.
 * @param found Up to `size + 1` rows, in the direction read; the extra one says there are more.
 * @param list The checked options.
 * @param seek Where the read started.
 */
export const toCursorPage = <T extends Doc>(
  found: T[],
  { size, sortBy }: CleanList,
  { from, back }: Seek,
): CursorPage<T> => {
  const more = found.length > size;
  const rows = found.slice(0, size);
  if (back) rows.reverse();
  const hasNext = back || more;
  const hasPrev = back ? more : from !== null;
  return {
    rows,
    nextCursor: hasNext ? cursorOf(rows.at(-1), sortBy) : null,
    prevCursor: hasPrev ? cursorOf(rows[0], sortBy) : null,
  };
};
