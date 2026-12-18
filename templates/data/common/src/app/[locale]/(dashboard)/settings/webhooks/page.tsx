/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The active workspace's webhooks: endpoints, secrets, deliveries.
 * @whererun [SERVER]
 */

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { WebhooksBody } from "@/components/webhooks/webhooks-body";
import { titled } from "@/i18n/metadata";
import { Messages } from "@/i18n/provider";

export const generateMetadata = titled("webhooks.title");

/** The page. */
const WebhooksPage = () => {
  const t = useTranslations("webhooks");
  return (
    <Messages ns={["webhooks"]}>
      <main id="main" className="mx-auto flex max-w-3xl flex-col gap-5 p-5">
        <h1 className="text-xl font-semibold">{t("title")}</h1>
        <Suspense fallback={<CardSkeleton />}>
          <WebhooksBody />
        </Suspense>
      </main>
    </Messages>
  );
};

export default WebhooksPage;
