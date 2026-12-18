/**
 * @file shell-label.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The label of a React Aria input.
 * @whererun [CLIENT]
 */

"use client";

import { Label } from "react-aria-components";

/**
 * The field's label, for inside a React Aria field.
 * @param props.children The label text.
 */
export const ShellLabel = ({ children }: { children: string }) => (
  <Label className="text-sm font-medium">{children}</Label>
);
