/**
 * @file input.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Text input primitive on the design tokens. shadcn's `input` replaces it when added.
 * @whererun [SHARED]
 */

import type { ComponentProps } from "react";

/**
 * A bordered text field.
 * @param props Input props; `className` is appended.
 */
export const Input = ({ className = "", ...props }: ComponentProps<"input">) => (
  <input
    className={`rounded-2 bg-surface-1 outline-accent border px-3 py-2 text-base ${className}`}
    {...props}
  />
);
