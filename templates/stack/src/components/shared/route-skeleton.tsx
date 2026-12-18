/**
 * @file route-skeleton.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Placeholder shown while a route streams: a heading and a row of card skeletons.
 * @whererun [SHARED]
 */

import { useTranslations } from "next-intl";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { Skeleton } from "@/components/shared/skeleton";

/** Busy region every loading.tsx renders, screen readers hear "Loading…"; the blocks are hidden. */
export const RouteSkeleton = () => {
  const t = useTranslations("feedback");
  return (
    <div aria-busy="true" data-route-skeleton className="mx-auto flex max-w-5xl flex-col gap-5 p-5">
      <span className="sr-only">{t("loading")}</span>
      <Skeleton className="h-lh w-1/4 text-xl" />
      <div className="grid gap-4 md:grid-cols-3">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    </div>
  );
};
