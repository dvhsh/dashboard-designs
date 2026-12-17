/**
 * @file skeleton.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A placeholder block that shimmers until content arrives; size it like the content it stands for.
 * @whererun [SHARED]
 */

/** Props for {@link Skeleton}. */
export type SkeletonProps = { className?: string };

/** Hidden from screen readers: the busy region around it announces loading once. */
export const Skeleton = ({ className = "" }: SkeletonProps) => (
  <div aria-hidden="true" className={`shimmer concentric ${className}`.trim()} />
);
