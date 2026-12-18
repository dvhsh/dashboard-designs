/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sample overview page: every design, motion and performance rule in one place. Replace its content, keep its shape.
 * @whererun [SERVER]
 */

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { Card } from "@/components/shared/card";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { CommandButton } from "@/components/shared/command-button";
import { OverviewStats } from "@/components/shared/overview-stats";
import { OverviewTraffic } from "@/components/shared/overview-traffic";
import { Prefetched } from "@/components/shared/prefetched";
import { SearchBox } from "@/components/shared/search-box";
import { SetupSection } from "@/components/shared/setup-section";
import { titled } from "@/i18n/metadata";
import { Messages } from "@/i18n/provider";
import { queryKeys } from "@/lib/query/keys";
import { listActivity } from "@/lib/sample/activity-data";
import { Activity } from "./activity";
import { LazyReportForm } from "./lazy-report-form";
import { RefreshAction } from "./refresh-action";

export const generateMetadata = titled("overview.title");

/**
 * Heading with the palette button and a hover-prefetched link; cached stats; prefetched,
 * optimistic activity with a palette action; search.
 */
const OverviewPage = () => {
  const t = useTranslations("overview");
  return (
    <Messages ns={["overview", "inputs"]}>
      <main id="main" className="mx-auto flex max-w-5xl flex-col gap-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-semibold">{t("title")}</h1>
          <div className="flex items-center gap-3">
            <CommandButton />
          </div>
        </div>
        <SetupSection />
        <RefreshAction />
        <Suspense
          fallback={
            <div className="grid gap-4 md:grid-cols-3">
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </div>
          }
        >
          <OverviewStats />
        </Suspense>
        <Suspense fallback={<CardSkeleton />}>
          <OverviewTraffic />
        </Suspense>
        <Suspense fallback={<CardSkeleton />}>
          <Prefetched queries={[{ queryKey: queryKeys.activity(), queryFn: listActivity }]}>
            <Activity />
          </Prefetched>
        </Suspense>
        <Card>
          <SearchBox />
        </Card>
        <LazyReportForm />
      </main>
    </Messages>
  );
};

export default OverviewPage;
