/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sample overview page: every design and motion rule in one place. Replace its content, keep its shape.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { Suspense } from "react";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { OverviewStats } from "@/components/shared/overview-stats";
import { Prefetched } from "@/components/shared/prefetched";
import { queryKeys } from "@/lib/query/keys";
import { listActivity } from "@/lib/sample/activity-data";
import { Activity } from "./activity";

export const metadata: Metadata = { title: "Overview" };

/** Heading on the page surface; stats stream in behind card-shaped skeletons; activity below. */
const OverviewPage = () => (
  <main className="mx-auto flex max-w-5xl flex-col gap-5 p-5">
    <h1 className="text-xl font-semibold">Overview</h1>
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
      <Prefetched queries={[{ queryKey: queryKeys.activity(), queryFn: listActivity }]}>
        <Activity />
      </Prefetched>
    </Suspense>
  </main>
);

export default OverviewPage;
