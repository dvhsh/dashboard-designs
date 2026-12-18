/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Records sample: the first page for this URL is fetched on the server and hydrated, so the table paints complete; later pages come from the query cache.
 * @whererun [SERVER]
 */

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { RecordsImport } from "@/components/records/records-import";
import { RecordsView } from "@/components/records/records-view";
import { Card } from "@/components/shared/card";
import { TableSkeleton } from "@/components/shared/table-skeleton";
import { PAGE_SIZE } from "@/constants/data-views";
import { titled } from "@/i18n/metadata";
import { Messages } from "@/i18n/provider";
import { importRecordsAction } from "./actions";

export const generateMetadata = titled("records.title");

type Search = Record<string, string | string[] | undefined>;

/** The records list. */
const RecordsPage = ({ searchParams }: { searchParams: Promise<Search> }) => {
  const t = useTranslations("records");
  return (
    <Messages ns={["records", "inputs"]}>
      <main id="main" className="mx-auto flex max-w-5xl flex-col gap-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-semibold">{t("title")}</h1>
          <RecordsImport importAction={importRecordsAction} />
        </div>
        <Card>
          <Suspense fallback={<TableSkeleton rows={PAGE_SIZE} columns={4} />}>
            <RecordsView searchParams={searchParams} />
          </Suspense>
        </Card>
      </main>
    </Messages>
  );
};

export default RecordsPage;
