/**
 * @file empty-message.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The message an empty place shows. Its kind says why it is empty, and the type
 *   requires the way out: first-run names the action, no-matches clears, error retries.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Press } from "@/components/shared/motion/press";

type Base = {
  /** What is missing, in one line. */
  title: ReactNode;
  /** Why, or what fills it. */
  body?: ReactNode;
};

/** Why it is empty, and what the user can do. */
export type EmptyMessageProps = Base &
  (
    | { kind?: "none" | "cleared"; action?: never; onClear?: never; onRetry?: never }
    | { kind: "first-run"; action: ReactNode; onClear?: never; onRetry?: never }
    | { kind: "no-matches"; onClear: () => void; action?: never; onRetry?: never }
    | { kind: "error"; onRetry: () => void; action?: never; onClear?: never }
  );

const BUTTON = "rounded-2 border px-3 py-2 text-sm";

const actionOf = (
  props: EmptyMessageProps,
  t: (key: "clearFilters" | "retry") => string,
): ReactNode => {
  switch (props.kind) {
    case "first-run":
      return props.action;
    case "no-matches":
      return (
        <Press className={BUTTON} onClick={props.onClear}>
          {t("clearFilters")}
        </Press>
      );
    case "error":
      return (
        <Press className={BUTTON} onClick={props.onRetry}>
          {t("retry")}
        </Press>
      );
    default:
      return null;
  }
};

/**
 * A centred empty message.
 * @param props See EmptyMessageProps.
 */
export const EmptyMessage = (props: EmptyMessageProps) => {
  const t = useTranslations("feedback");
  return (
    <div className="flex flex-col items-center gap-3 px-5 py-7 text-center">
      <p className="text-base font-medium">{props.title}</p>
      {props.body && <p className="text-muted-fg text-sm">{props.body}</p>}
      {actionOf(props, t)}
    </div>
  );
};
