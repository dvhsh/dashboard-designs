/**
 * @file form-skeleton.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A loading stand-in shaped like a form: one label, input box and optional hint per field, then a full-width button, each at the real control's height, so the card does not jump when the form arrives.
 * @whererun [SHARED]
 */

import { Skeleton } from "@/components/shared/skeleton";

/** One field of the form it stands in for. */
export type SkeletonField = { name: string; hint?: boolean };

/**
 * The skeleton. Boxes use the Input and button paddings and text sizes, not fixed heights.
 * @param props.fields The real form's fields, in order.
 */
export const FormSkeleton = ({ fields }: { fields: SkeletonField[] }) => (
  <div aria-hidden="true" className="flex flex-col gap-4">
    {fields.map((field) => (
      <div key={field.name} className="flex flex-col gap-1">
        <Skeleton className="h-lh w-1/4 text-sm" />
        <div className="rounded-2 border px-3 py-2 text-base">
          <div className="h-lh" />
        </div>
        {field.hint ? <Skeleton className="h-lh w-1/2 text-sm" /> : null}
      </div>
    ))}
    <div className="shimmer concentric py-2 text-sm">
      <div className="h-lh" />
    </div>
  </div>
);
