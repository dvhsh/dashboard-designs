/**
 * @file route-skeleton.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Placeholder shown while a route streams: a heading and a row of card skeletons.
 * @whererun [SHARED]
 */

import { CardSkeleton } from "@/components/shared/card-skeleton";
import { Skeleton } from "@/components/shared/skeleton";

/** Busy region every loading.tsx renders, so screen readers hear one consistent state. */
export const RouteSkeleton = () => (
  <div
    aria-busy="true"
    aria-live="polite"
    data-route-skeleton
    className="mx-auto flex max-w-5xl flex-col gap-5 p-5"
  >
    <Skeleton className="h-6 w-1/4" />
    <div className="grid gap-4 md:grid-cols-3">
      <CardSkeleton />
      <CardSkeleton />
      <CardSkeleton />
    </div>
  </div>
);
