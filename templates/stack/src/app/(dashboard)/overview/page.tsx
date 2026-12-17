/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sample overview page: every design rule in one place. Replace its content, keep its shape.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { Suspense } from "react";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { OverviewStats } from "@/components/shared/overview-stats";

export const metadata: Metadata = { title: "Overview" };

/** Heading on the page surface; stats stream in behind card-shaped skeletons. */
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
  </main>
);

export default OverviewPage;
