/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Records sample: the first page for this URL is fetched on the server and hydrated, so the table paints complete; later pages come from the query cache.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { Suspense } from "react";
import { RecordsView } from "@/components/records/records-view";
import { Card } from "@/components/shared/card";
import { TableSkeleton } from "@/components/shared/table-skeleton";
import { PAGE_SIZE } from "@/constants/data-views";

export const metadata: Metadata = { title: "Records" };

type Search = Record<string, string | string[] | undefined>;

/** The records list. */
const RecordsPage = ({ searchParams }: { searchParams: Promise<Search> }) => (
  <main id="main" className="mx-auto flex max-w-5xl flex-col gap-5 p-5">
    <h1 className="text-xl font-semibold">Records</h1>
    <Card>
      <Suspense fallback={<TableSkeleton rows={PAGE_SIZE} columns={4} />}>
        <RecordsView searchParams={searchParams} />
      </Suspense>
    </Card>
  </main>
);

export default RecordsPage;
