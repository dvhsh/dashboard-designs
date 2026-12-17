/**
 * @file empty-message.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The message an empty list shows: what is missing and the next thing to do.
 * @whererun [SHARED]
 */

import type { ReactNode } from "react";

/**
 * A centred empty message.
 * @param props.title What is missing, in one line.
 * @param props.body Why, or what fills it.
 * @param props.action The next step, usually a button.
 */
export const EmptyMessage = ({
  title,
  body,
  action,
}: {
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
}) => (
  <div className="flex flex-col items-center gap-3 px-5 py-7 text-center">
    <p className="text-base font-medium">{title}</p>
    {body && <p className="text-muted-fg text-sm">{body}</p>}
    {action}
  </div>
);
