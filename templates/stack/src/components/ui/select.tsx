/**
 * @file select.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Native select styled like Input.
 * @whererun [SHARED]
 */

import type { ComponentProps } from "react";

/** A native `<select>`: keyboard, screen readers and phone pickers come free. */
export const Select = ({ className = "", ...props }: ComponentProps<"select">) => (
  <select
    className={`rounded-2 bg-surface-1 outline-accent border px-3 py-2 text-base ${className}`}
    {...props}
  />
);
