/**
 * @file records-view.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Fetches the records page the URL names on the server and hydrates it, so the table paints complete.
 * @whererun [SERVER]
 */

import { RecordsTable } from "@/components/records/records-table";
import { Prefetched } from "@/components/shared/prefetched";
import { parseListQuery } from "@/lib/data-views/paging";
import { queryKeys } from "@/lib/query/keys";
import { RECORDS_LIST } from "@/lib/query/records";
import { listRecords } from "@/lib/sample/records-data";

type Search = Record<string, string | string[] | undefined>;

/**
 * Prefetches the page the URL names, then hands it to the client table.
 * @param props.searchParams The page's search params.
 */
export const RecordsView = async ({ searchParams }: { searchParams: Promise<Search> }) => {
  const query = parseListQuery(await searchParams, RECORDS_LIST);
  return (
    <Prefetched
      queries={[
        { queryKey: queryKeys.records(query), queryFn: ({ signal }) => listRecords(query, signal) },
      ]}
    >
      <RecordsTable />
    </Prefetched>
  );
};
