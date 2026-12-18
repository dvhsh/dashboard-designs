/**
 * @file inline-notice.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Against banner blindness: a notice that sits beside what it is about, not in a
 *   strip across the top. Danger cannot be dismissed. A notice that appears in response to
 *   something (live) is announced; one present on first paint is read in place.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useEffect } from "react";
import { Press } from "@/components/shared/motion/press";
import { announce } from "@/lib/feedback/announce";

const TONE = {
  info: "border-border",
  warning: "border-warning bg-warning/10",
  danger: "border-danger bg-danger/10",
} as const;

/**
 * An inline notice.
 * @param props.tone info, warning or danger.
 * @param props.title The point, in one line.
 * @param props.children Detail.
 * @param props.action The fix, usually a button or link.
 * @param props.onDismiss Shows a dismiss button; ignored for danger.
 * @param props.live Announce on mount: set when the notice appears after the page loaded.
 */
export const InlineNotice = ({
  tone,
  title,
  children,
  action,
  onDismiss,
  live = false,
}: {
  tone: keyof typeof TONE;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  onDismiss?: () => void;
  live?: boolean;
}) => {
  useEffect(() => {
    if (live) return announce(title, { assertive: tone === "danger" });
  }, [live, title, tone]);
  const t = useTranslations("feedback");
  const dismissible = tone !== "danger" && onDismiss;
  return (
    <div className={`concentric flex items-start gap-3 border p-3 text-sm ${TONE[tone]}`}>
      <div className="flex flex-1 flex-col gap-1">
        <p className="font-medium">{title}</p>
        {children && <div className="text-muted-fg">{children}</div>}
        {action}
      </div>
      {dismissible && (
        <Press aria-label={t("dismiss")} className="text-muted-fg px-2" onClick={onDismiss}>
          <span aria-hidden="true">×</span>
        </Press>
      )}
    </div>
  );
};
