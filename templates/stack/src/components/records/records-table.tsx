/**
 * @file records-table.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The records list: search, page size, sortable table and pager, all driven by the URL and served from the query cache.
 * @whererun [CLIENT]
 */

"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { ResetRecords } from "@/components/records/reset-records";
import { type Column, DataTable } from "@/components/shared/data-table";
import { DateRangePicker } from "@/components/shared/inputs/date-range-picker";
import { Press } from "@/components/shared/motion/press";
import { OffsetPager } from "@/components/shared/offset-pager";
import { TableSkeleton } from "@/components/shared/table-skeleton";
import { useDebouncedValue } from "@/components/shared/use-debounced-value";
import { useUndoToast } from "@/components/shared/use-undo-toast";
import { useUrlParams } from "@/components/shared/use-url-params";
import { Input } from "@/components/ui/input";
import { PAGE_PARAMS, PAGE_SIZES } from "@/constants/data-views";
import { type ListQuery, parseListQuery } from "@/lib/data-views/paging";
import { queryKeys } from "@/lib/query/keys";
import { removeFromPages } from "@/lib/query/optimistic";
import {
  deleteRecordRequest,
  fetchRecords,
  RECORDS_LIST,
  recordsSearch,
  type SampleRecord,
} from "@/lib/query/records";

/**
 * The data columns, in the page's locale.
 * @param t Translates `records.columns` keys.
 * @param format next-intl's formatter, for money and dates.
 */
const dataColumns = (
  t: (key: "title" | "kind" | "amount" | "created") => string,
  format: ReturnType<typeof useFormatter>,
): Column<SampleRecord>[] => [
  {
    id: "title",
    header: t("title"),
    cell: (r) => <span translate="no">{r.title}</span>,
    sortable: true,
    mobile: "primary",
  },
  {
    id: "kind",
    header: t("kind"),
    cell: (r) => <span translate="no">{r.kind}</span>,
    mobile: "hide",
  },
  {
    id: "amount",
    header: t("amount"),
    cell: (r) => format.number(r.amount, { style: "currency", currency: "USD" }),
    numeric: true,
    sortable: true,
  },
  {
    id: "createdAt",
    header: t("created"),
    cell: (r) => (
      <span translate="no">
        {format.dateTime(new Date(r.createdAt), { dateStyle: "medium", timeZone: "UTC" })}
      </span>
    ),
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
  const t = useTranslations("records");
  const format = useFormatter();
  const utcDay = (iso: string) =>
    format.dateTime(new Date(`${iso}T00:00:00Z`), { dateStyle: "medium", timeZone: "UTC" });
  const { params, set, setMany } = useUrlParams();
  const query = parseListQuery(params, RECORDS_LIST);
  const [text, setText] = useState(query.q);
  const debounced = useDebouncedValue(text);
  // The last q this box wrote or adopted, and whether this search already has a history entry.
  const written = useRef(query.q);
  const searching = useRef(false);
  const setRef = useRef(set);
  useEffect(() => {
    setRef.current = set;
  }, [set]);

  // Back, forward and Clear filters change q from outside: the box follows, and writes nothing.
  useEffect(() => {
    if (query.q === written.current) return;
    written.current = query.q;
    searching.current = false;
    setText(query.q);
  }, [query.q]);

  // A new search pushes one history entry; refining it replaces that entry.
  useEffect(() => {
    const q = debounced.trim();
    if (q === written.current) return;
    written.current = q;
    setRef.current("q", q, {
      mode: searching.current ? "replace" : "push",
      reset: PAGE_PARAMS,
      scroll: false,
    });
    searching.current = true;
  }, [debounced]);

  const client = useQueryClient();
  // The row is hidden (removal.isPending) until the write settles. On success it leaves every
  // cached page in place, with no refetch; on failure the cache was never touched, so it reappears.
  const deleteRecord = useMutation({
    mutationFn: deleteRecordRequest,
    onSuccess: (_data, id) =>
      removeFromPages<SampleRecord>(client, queryKeys.recordsAll(), (r) => r.id === id),
  });
  const removal = useUndoToast<SampleRecord>({
    getId: (r) => r.id,
    getLabel: (r) => r.title,
    onCommit: (r) => deleteRecord.mutateAsync(r.id),
  });
  const { remove } = removal;
  const columns = useMemo<Column<SampleRecord>[]>(
    () => [
      ...dataColumns((key) => t(`columns.${key}`), format),
      {
        id: "actions",
        header: t("columns.actions"),
        cell: (r) => (
          <Press
            aria-label={t("deleteRecord", { title: r.title })}
            className="concentric text-danger px-2 py-1 text-sm"
            onClick={() => remove(r)}
          >
            {t("delete")}
          </Press>
        ),
      },
    ],
    [remove, t, format],
  );

  const { data, isPlaceholderData, isError } = useQuery({
    ...recordsQuery(query),
    placeholderData: keepPreviousData,
  });

  // A page past the end: the server clamped it, so the URL (and cache key) follow.
  useEffect(() => {
    if (!data || isPlaceholderData || data.page === query.page) return;
    set("page", data.page === 1 ? null : String(data.page), { mode: "replace", scroll: false });
  }, [data, isPlaceholderData, query.page, set]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Input
          type="search"
          aria-label={t("search")}
          placeholder={t("search")}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <DateRangePicker
          name="created"
          label={t("createdFilter")}
          presets
          timeZone="UTC"
          value={
            query.createdFrom && query.createdTo
              ? { from: query.createdFrom, to: query.createdTo }
              : null
          }
          onChange={(range) =>
            setMany(
              { createdFrom: range?.from ?? null, createdTo: range?.to ?? null },
              { reset: PAGE_PARAMS, scroll: false },
            )
          }
        />
        {/* A link may carry one end only: the picker cannot show half a range, so say it here. */}
        {(query.createdFrom || query.createdTo) && !(query.createdFrom && query.createdTo) ? (
          <p className="flex items-center gap-2 text-sm">
            {query.createdFrom
              ? t("createdFromOnly", { date: utcDay(query.createdFrom) })
              : t("createdUntilOnly", { date: utcDay(query.createdTo ?? "") })}
          </p>
        ) : null}
        {query.createdFrom || query.createdTo ? (
          <Press
            className="concentric border px-3 py-1 text-sm"
            onClick={() =>
              setMany({ createdFrom: null, createdTo: null }, { reset: PAGE_PARAMS, scroll: false })
            }
          >
            {t("clearDates")}
          </Press>
        ) : null}
        <fieldset className="flex items-center gap-1 text-sm">
          <legend className="sr-only">{t("rowsPerPage")}</legend>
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
        {/* A download, not a page: a plain link with the list's own query. */}
        <a
          href={`/api/records/export?${recordsSearch(query)}`}
          download
          className="concentric border px-3 py-1 text-sm"
        >
          {t("exportCsv")}
        </a>
        <ResetRecords />
      </div>
      {isError && (
        <p role="alert" className="text-danger text-sm">
          {t("loadFailed")}
        </p>
      )}
      {!data && !isError && <TableSkeleton rows={query.size} columns={columns.length} />}
      {data && (
        <>
          <DataTable
            sort={query.sort}
            dir={query.dir}
            columns={columns}
            rows={data.rows.filter((r) => !removal.isPending(r))}
            getRowKey={(r) => r.id}
            caption={t("title")}
            empty={t("empty")}
            filterKeys={["q", "createdFrom", "createdTo"]}
            busy={isPlaceholderData}
            scrollClassName="max-h-svh"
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
