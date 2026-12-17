/**
 * @file route-skeleton.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Placeholder shown while a route streams. The design stage gives it a look.
 * @whererun [SHARED]
 */

/** Busy region every loading.tsx renders, so screen readers hear one consistent state. */
export function RouteSkeleton() {
  return <div aria-busy="true" aria-live="polite" data-route-skeleton />;
}
