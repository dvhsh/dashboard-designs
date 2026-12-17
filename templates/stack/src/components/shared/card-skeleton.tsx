/**
 * @file card-skeleton.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Placeholder with a card's exact shape: title row and two text rows.
 * @whererun [SHARED]
 */

import { Card } from "@/components/shared/card";
import { Skeleton } from "@/components/shared/skeleton";

/** A Card-sized skeleton. Each row is one line tall at the text size it stands in for (`h-lh`), so nothing moves when data arrives. */
export const CardSkeleton = () => (
  <Card>
    <Skeleton className="h-lh w-1/3 text-sm" />
    <Skeleton className="h-lh w-2/3 text-xl" />
    <Skeleton className="h-lh w-1/4 text-xs" />
  </Card>
);
