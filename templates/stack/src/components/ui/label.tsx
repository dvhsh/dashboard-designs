/**
 * @file label.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Form label primitive. shadcn's `label` replaces it when added.
 * @whererun [SHARED]
 */

import type { ComponentProps } from "react";

/**
 * A small muted label.
 * @param props Label props; pass `htmlFor`. `className` is appended.
 */
export const Label = ({ className = "", ...props }: ComponentProps<"label">) => (
  // biome-ignore lint/a11y/noLabelWithoutControl: callers pass htmlFor.
  <label className={`text-muted-fg text-sm ${className}`} {...props} />
);
