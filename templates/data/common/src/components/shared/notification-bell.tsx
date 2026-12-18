/**
 * @file notification-bell.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The bell in the app shell: a link to /notifications whose name carries the unread count, checked every minute and when the window regains focus.
 * @whererun [CLIENT]
 */

"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useChangeFlash } from "@/components/shared/motion/use-change-flash";
import { NOTIFICATION_POLL_MS } from "@/constants/notifications";
import { Link } from "@/i18n/navigation";

/** The unread count, or 0 when it cannot be read (signed out, offline). */
const fetchUnread = async ({ signal }: { signal: AbortSignal }): Promise<number> => {
  const res = await fetch("/api/notifications/unread", { signal });
  if (!res.ok) return 0;
  const body = (await res.json()) as { unread?: unknown };
  return typeof body.unread === "number" ? body.unread : 0;
};

/** The bell. */
export const NotificationBell = () => {
  const t = useTranslations("notifications");
  const { data } = useQuery({
    queryKey: ["notifications", "unread"],
    queryFn: fetchUnread,
    refetchInterval: NOTIFICATION_POLL_MS,
    refetchOnWindowFocus: true,
  });
  const unread = data ?? 0;
  // A count that moves while the page is open gets a short highlight (not the first load).
  const flash = useChangeFlash(data);
  return (
    <Link
      href="/notifications"
      aria-label={unread > 0 ? t("bellUnread", { count: unread }) : t("bell")}
      className="concentric relative inline-flex size-6 items-center justify-center"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
      {unread > 0 ? (
        <span
          aria-hidden="true"
          {...flash}
          className="bg-accent text-accent-fg absolute -end-1 -top-1 rounded-full px-1 text-xs tabular-nums"
        >
          {unread > 99 ? "99+" : unread}
        </span>
      ) : null}
    </Link>
  );
};
