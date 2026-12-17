/**
 * @file data-table.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A table from a column list: sort headers that write the URL, an empty message that tells nothing-yet from no-matches, a busy state that keeps old rows, and a windowed body above LAYOUT_ROW_LIMIT rows.
 * @whererun [CLIENT]
 */

"use client";

import { type ReactNode, useRef } from "react";
import { EmptyMessage } from "@/components/shared/empty-message";
import { EmptyState } from "@/components/shared/motion/empty-state";
import { Press } from "@/components/shared/motion/press";
import { useUrlParams } from "@/components/shared/use-url-params";
import { VirtualTableBody } from "@/components/shared/virtual-table-body";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PAGE_PARAMS } from "@/constants/data-views";
import { LAYOUT_ROW_LIMIT } from "@/constants/motion";
import type { SortDir } from "@/lib/data-views/paging";

/** One column of a {@link DataTable}. */
export type Column<T> = {
  /** URL sort key, and the React key. */
  id: string;
  /** Header content. A non-string header needs `label`. */
  header: ReactNode;
  /** Renders the body cell for a row. */
  cell: (row: T) => ReactNode;
  /** Caption for the stacked phone layout; required when `header` is not a string. */
  label?: string;
  /** Numbers: tabular figures, aligned to the end. */
  numeric?: boolean;
  /** Header becomes a button that sorts by `id`. */
  sortable?: boolean;
  /** `primary` titles the phone card; `hide` drops the cell below 640px. */
  mobile?: "primary" | "hide";
};

type DataTableProps<T> = {
  /** The sort in force: the parsed query's, so a default sort shows as active. */
  sort: string;
  /** The direction in force, from the parsed query. */
  dir: SortDir;
  columns: readonly Column<T>[];
  rows: readonly T[];
  getRowKey: (row: T) => string;
  /** The table's accessible name. */
  caption: string;
  /** Shown when there are no rows and no filters: nothing exists yet. */
  empty: ReactNode;
  /** Shown when filters match nothing; defaults to a message with "Clear filters". */
  noMatches?: ReactNode;
  /** URL keys that count as filters; "Clear filters" deletes them. */
  filterKeys?: readonly string[];
  /** True while the next page loads: rows stay, the table is marked busy. */
  busy?: boolean;
  /** Classes for the scroll box of a windowed table, e.g. its height. */
  scrollClassName?: string;
};

const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;

/**
 * A table whose sort headers write the URL. Pass `sort` and `dir` from `parseListQuery`, so
 * defaults and invalid values match what the server sorted by.
 * @param props See {@link DataTableProps}.
 */
export const DataTable = <T,>({
  sort,
  dir,
  columns,
  rows,
  getRowKey,
  caption,
  empty,
  noMatches,
  filterKeys = ["q"],
  busy = false,
  scrollClassName = "max-h-screen",
}: DataTableProps<T>) => {
  const { params, setMany } = useUrlParams();
  const scrollRef = useRef<HTMLDivElement>(null);
  const filtered = filterKeys.some((k) => params.get(k));
  const windowed = rows.length > LAYOUT_ROW_LIMIT;

  const sortBy = (id: string) =>
    setMany(
      { sort: id, dir: sort === id && dir === "asc" ? "desc" : "asc" },
      { reset: PAGE_PARAMS },
    );
  const clearFilters = () => setMany({}, { reset: [...filterKeys, ...PAGE_PARAMS] });

  const fallback = filtered ? (
    (noMatches ?? (
      <EmptyMessage
        title="No matches"
        body="Nothing matches these filters."
        action={
          <Press className="rounded-2 border px-3 py-2 text-sm" onClick={clearFilters}>
            Clear filters
          </Press>
        }
      />
    ))
  ) : typeof empty === "string" ? (
    <EmptyMessage title={empty} />
  ) : (
    empty
  );

  const cells = (row: T) =>
    columns.map((c) => (
      <TableCell
        key={c.id}
        data-label={c.label ?? (typeof c.header === "string" ? c.header : undefined)}
        className={`${c.numeric ? "text-end tabular-nums" : ""} ${c.mobile === "hide" ? "max-sm:hidden" : ""} ${c.mobile === "primary" ? "max-sm:font-medium" : ""}`}
      >
        {c.cell(row)}
      </TableCell>
    ));

  const table = (
    <Table
      aria-busy={busy || undefined}
      className={busy ? "opacity-60 transition-opacity" : "transition-opacity"}
    >
      <TableCaption>{caption}</TableCaption>
      <TableHeader className={windowed ? "surface-2 sticky top-0" : ""}>
        <TableRow>
          {columns.map((c) => (
            <TableHead
              key={c.id}
              className={c.numeric ? "text-end" : ""}
              aria-sort={c.sortable ? (sort === c.id ? ARIA_SORT[dir] : "none") : undefined}
            >
              {c.sortable ? (
                <Press className="inline-flex items-center gap-1" onClick={() => sortBy(c.id)}>
                  {c.header}
                  <span aria-hidden="true">{sort === c.id ? (dir === "asc" ? "↑" : "↓") : ""}</span>
                </Press>
              ) : (
                c.header
              )}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {windowed ? (
          <VirtualTableBody
            count={rows.length}
            scrollRef={scrollRef}
            colSpan={columns.length}
            renderRow={(index, props) => {
              const row = rows[index] as T;
              return (
                <TableRow key={getRowKey(row)} {...props}>
                  {cells(row)}
                </TableRow>
              );
            }}
          />
        ) : (
          rows.map((row) => <TableRow key={getRowKey(row)}>{cells(row)}</TableRow>)
        )}
      </TableBody>
    </Table>
  );

  return (
    <EmptyState empty={rows.length === 0} fallback={fallback}>
      {windowed ? (
        <div ref={scrollRef} className={`overflow-y-auto ${scrollClassName}`}>
          {table}
        </div>
      ) : (
        table
      )}
    </EmptyState>
  );
};
