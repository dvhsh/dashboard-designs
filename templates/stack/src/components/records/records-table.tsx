/**
 * @file records-table.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The records list: search, page size, sortable table and pager, all driven by the URL and served from the query cache.
 * @whererun [CLIENT]
 */

"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { type Column, DataTable } from "@/components/shared/data-table";
import { Press } from "@/components/shared/motion/press";
import { OffsetPager } from "@/components/shared/offset-pager";
import { TableSkeleton } from "@/components/shared/table-skeleton";
import { useDebouncedValue } from "@/components/shared/use-debounced-value";
import { useUrlParams } from "@/components/shared/use-url-params";
import { Input } from "@/components/ui/input";
import { PAGE_PARAMS, PAGE_SIZES } from "@/constants/data-views";
import { type ListQuery, parseListQuery } from "@/lib/data-views/paging";
import { queryKeys } from "@/lib/query/keys";
import { fetchRecords, RECORDS_LIST, type SampleRecord } from "@/lib/query/records";

const money = new Intl.NumberFormat("en", { style: "currency", currency: "USD" });
const day = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

const COLUMNS: Column<SampleRecord>[] = [
  { id: "title", header: "Title", cell: (r) => r.title, sortable: true, mobile: "primary" },
  { id: "kind", header: "Kind", cell: (r) => r.kind, mobile: "hide" },
  {
    id: "amount",
    header: "Amount",
    cell: (r) => money.format(r.amount),
    numeric: true,
    sortable: true,
  },
  {
    id: "createdAt",
    header: "Created",
    cell: (r) => day.format(new Date(r.createdAt)),
    sortable: true,
  },
];

/** Query options for one records page; shared by the table, the pager's hover warm-up and the server prefetch. */
export const recordsQuery = (query: ListQuery) => ({
  queryKey: queryKeys.records(query),
  queryFn: ({ signal }: { signal: AbortSignal }) => fetchRecords(query, signal),
});

/** Search, page sizes, the table and the pager. */
export const RecordsTable = () => {
  const { params, set } = useUrlParams();
  const query = parseListQuery(params, RECORDS_LIST);
  const [text, setText] = useState(query.q);
  const debounced = useDebouncedValue(text);

  useEffect(() => {
    if (debounced.trim() !== query.q)
      set("q", debounced.trim(), { mode: "replace", reset: PAGE_PARAMS, scroll: false });
  }, [debounced, query.q, set]);

  const { data, isPlaceholderData, isError } = useQuery({
    ...recordsQuery(query),
    placeholderData: keepPreviousData,
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Input
          type="search"
          aria-label="Search records"
          placeholder="Search records"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <fieldset className="flex items-center gap-1 text-sm">
          <legend className="sr-only">Rows per page</legend>
          {PAGE_SIZES.map((size) => (
            <Press
              key={size}
              aria-pressed={query.size === size}
              className={`concentric border px-3 py-1 tabular-nums ${query.size === size ? "bg-accent text-accent-fg" : ""}`}
              onClick={() => set("size", String(size), { reset: PAGE_PARAMS, scroll: false })}
            >
              {size}
            </Press>
          ))}
        </fieldset>
      </div>
      {isError && (
        <p role="alert" className="text-danger text-sm">
          Records could not load. Try again.
        </p>
      )}
      {!data && !isError && <TableSkeleton rows={query.size} columns={COLUMNS.length} />}
      {data && (
        <>
          <DataTable
            columns={COLUMNS}
            rows={data.rows}
            getRowKey={(r) => r.id}
            caption="Records"
            empty="No records yet"
            busy={isPlaceholderData}
            scrollClassName="max-h-screen"
          />
          <OffsetPager
            page={data.page}
            total={data.total}
            size={data.size}
            queryFor={(page) => recordsQuery({ ...query, page })}
          />
        </>
      )}
    </div>
  );
};
