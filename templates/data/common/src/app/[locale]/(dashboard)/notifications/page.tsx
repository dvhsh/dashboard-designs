/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The notification inbox and its email settings.
 * @whererun [SERVER]
 */

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { InboxBody } from "@/components/notifications/inbox-body";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { titled } from "@/i18n/metadata";
import { Messages } from "@/i18n/provider";

export const generateMetadata = titled("notifications.title");

/** The page. */
const NotificationsPage = () => {
  const t = useTranslations("notifications");
  return (
    <Messages ns={["notifications"]}>
      <main id="main" className="mx-auto flex max-w-3xl flex-col gap-5 p-5">
        <h1 className="text-xl font-semibold">{t("title")}</h1>
        <Suspense fallback={<CardSkeleton />}>
          <InboxBody />
        </Suspense>
      </main>
    </Messages>
  );
};

export default NotificationsPage;
