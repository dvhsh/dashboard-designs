/**
 * @file card-skeleton.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Placeholder with a card's exact shape: title row and two text rows.
 * @whererun [SHARED]
 */

import { Card } from "@/components/shared/card";
import { Skeleton } from "@/components/shared/skeleton";

/** A Card-sized skeleton. Its rows match a card's title and value line heights. */
export const CardSkeleton = () => (
  <Card>
    <Skeleton className="h-4 w-1/3" />
    <Skeleton className="h-5 w-2/3" />
    <Skeleton className="h-4 w-1/2" />
  </Card>
);
