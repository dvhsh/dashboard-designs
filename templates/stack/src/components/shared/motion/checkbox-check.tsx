/**
 * @file checkbox-check.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Checkbox check: the native checkbox, drawn over by a box whose tick draws in.
 * @whererun [CLIENT]
 */

"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { CheckDraw } from "./check-draw";

/**
 * A native checkbox, visually replaced by a box whose tick draws in. Keyboard, form and
 * screen-reader behaviour stay the input's own.
 * @param props.checked Whether it is checked.
 * @param props.onCheckedChange Called with the new value.
 * @param props.label Accessible name.
 */
export const CheckboxCheck = ({
  checked,
  onCheckedChange,
  label,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
}) => (
  <span className="relative inline-grid size-4 place-items-center">
    <Checkbox
      aria-label={label}
      checked={checked}
      onChange={(event) => onCheckedChange(event.target.checked)}
      className="peer absolute inset-0 cursor-pointer opacity-0"
    />
    <span
      aria-hidden="true"
      className={`border-border pointer-events-none grid size-4 place-items-center rounded-sm border transition-colors peer-focus-visible:outline-2 ${checked ? "bg-accent text-accent-fg border-accent" : ""}`}
    >
      <CheckDraw drawn={checked} className="size-3" />
    </span>
  </span>
);
