/**
 * @file disclosure.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Progressive disclosure: a native <details>, so the keyboard, screen readers,
 *   find-in-page and no-JS all work. Use it for advanced options and long detail, never for
 *   anything a person needs to finish the task.
 * @whererun [CLIENT]
 */

"use client";

import type { ReactNode } from "react";

/**
 * A summary line that shows or hides what follows.
 * @param props.summary The always-visible line: say what is inside ("Advanced options").
 * @param props.defaultOpen Start open.
 * @param props.onOpenChange Called with the new state on each toggle.
 * @param props.children The hidden content.
 * @param props.className Classes for the `<details>`.
 */
export const Disclosure = ({
  summary,
  defaultOpen,
  onOpenChange,
  children,
  className,
}: {
  summary: ReactNode;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
  className?: string;
}) => (
  <details
    open={defaultOpen}
    onToggle={(e) => onOpenChange?.(e.currentTarget.open)}
    className={`disclosure ${className ?? ""}`}
  >
    <summary className="concentric flex min-h-6 cursor-pointer items-center gap-2 text-sm font-medium">
      <span aria-hidden="true" className="disclosure-chevron">
        ›
      </span>
      {summary}
    </summary>
    <div className="pt-2">{children}</div>
  </details>
);
