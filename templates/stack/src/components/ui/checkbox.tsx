/**
 * @file checkbox.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Native checkbox in the accent colour.
 * @whererun [SHARED]
 */

import type { ComponentProps } from "react";

/** A native checkbox. Wrap it in a Label with its text. */
export const Checkbox = ({ className = "", ...props }: Omit<ComponentProps<"input">, "type">) => (
  <input type="checkbox" className={`accent-accent size-4 ${className}`} {...props} />
);
