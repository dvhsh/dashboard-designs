/**
 * @file learn-more-hover.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description "Learn more" hover: the arrow nudges forward and an underline grows from the
 *   start, on hover and on keyboard focus alike. CSS only.
 * @whererun [SHARED]
 */

import type { ReactNode } from "react";
import { PrefetchLink } from "@/components/shared/prefetch-link";
import type { AppPath } from "@/i18n/navigation";

/**
 * A text link with an arrow.
 * @param props.href Where it goes.
 * @param props.children The text.
 */
export const LearnMoreHover = ({ href, children }: { href: AppPath; children: ReactNode }) => (
  <PrefetchLink href={href} className="group text-accent inline-flex items-center gap-1 text-sm">
    <span className="relative">
      {children}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 -bottom-px h-px origin-left scale-x-0 bg-current transition-transform group-hover:scale-x-100 group-focus-visible:scale-x-100"
      />
    </span>
    <span
      aria-hidden="true"
      className="transition-transform group-hover:translate-x-1 group-focus-visible:translate-x-1"
    >
      →
    </span>
  </PrefetchLink>
);
