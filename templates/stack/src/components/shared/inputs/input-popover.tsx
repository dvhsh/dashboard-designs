/**
 * @file input-popover.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The popover React Aria inputs open: a level-3 surface that grows from the trigger's edge with the house ease-out, and just fades under reduced motion.
 * @whererun [CLIENT]
 */

"use client";

import type { ReactNode } from "react";
import { Popover as AriaPopover } from "react-aria-components";

/**
 * A popover for a combobox list or a calendar. Width follows the trigger unless `wide`.
 * @param props.children The list or calendar.
 * @param props.wide Size to content instead of the trigger.
 */
export const InputPopover = ({
  children,
  wide = false,
}: {
  children: ReactNode;
  wide?: boolean;
}) => (
  <AriaPopover
    offset={4}
    data-wide={wide || undefined}
    className="surface-3 rounded-3 popover-pop border p-1"
  >
    {children}
  </AriaPopover>
);
