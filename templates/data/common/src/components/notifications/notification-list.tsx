/**
 * @file notification-list.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The inbox: newest first, unread ones marked; opening one marks it read, Mark all read clears them, and a test notification shows the whole path.
 * @whererun [CLIENT]
 */

"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { sendTestNotificationAction } from "@/app/[locale]/(dashboard)/notifications/actions";
import { EmptyMessage } from "@/components/shared/empty-message";
import { Press } from "@/components/shared/motion/press";
import { Link } from "@/i18n/navigation";
import { useText } from "@/i18n/use-text";
import { announce } from "@/lib/feedback/announce";

/** One row as the page passes it. */
export type InboxItem = {
  id: string;
  text: string;
  href: string | null;
  createdAt: string;
  read: boolean;
};

const post = (body: { ids: string[] } | { all: true }) =>
  fetch("/api/notifications/read", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

/** The list and its actions. */
export const NotificationList = ({ items: initial }: { items: InboxItem[] }) => {
  const t = useTranslations("notifications");
  const text = useText();
  const client = useQueryClient();
  const [items, setItems] = useState(initial);
  const refreshBell = () => client.invalidateQueries({ queryKey: ["notifications", "unread"] });

  const readOne = (id: string) => {
    setItems((all) => all.map((n) => (n.id === id ? { ...n, read: true } : n)));
    void post({ ids: [id] }).then(refreshBell);
  };
  const readAll = () => {
    setItems((all) => all.map((n) => ({ ...n, read: true })));
    void post({ all: true }).then(refreshBell);
  };
  const test = async () => {
    const { ok } = await sendTestNotificationAction();
    if (!ok) {
      announce(t("testLimited"));
      return;
    }
    // The new one is on the server: reload the page's list (the reload reads it out).
    window.location.reload();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Press
          className="concentric border px-3 py-1 text-sm"
          onClick={readAll}
          disabled={!items.some((n) => !n.read)}
        >
          {t("markAllRead")}
        </Press>
        <Press className="concentric border px-3 py-1 text-sm" onClick={() => void test()}>
          {t("test")}
        </Press>
      </div>
      {items.length === 0 ? (
        <EmptyMessage title={t("empty")} />
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((n) => (
            <li key={n.id} className="flex items-start gap-2">
              {n.read ? null : <span className="sr-only">{t("unread")}</span>}
              <span
                aria-hidden="true"
                className={`mt-2 size-1 rounded-full ${n.read ? "" : "bg-accent"}`}
              />
              {n.href ? (
                <Link
                  href={n.href as "/settings"}
                  onClick={() => readOne(n.id)}
                  className={n.read ? "text-muted-fg" : "font-medium"}
                >
                  {text(n.text)}
                </Link>
              ) : (
                <Press
                  className={`text-start ${n.read ? "text-muted-fg" : "font-medium"}`}
                  onClick={() => readOne(n.id)}
                >
                  {text(n.text)}
                </Press>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
