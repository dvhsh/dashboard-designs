/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Settings: name, theme and, for admins, invites. Links to Security.
 * @whererun [SERVER]
 */

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { SettingsBody } from "@/components/settings/settings-body";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { titled } from "@/i18n/metadata";
import { Messages } from "@/i18n/provider";

export const generateMetadata = titled("settings.title");

/** The settings page. */
const SettingsPage = () => {
  const t = useTranslations("settings");
  return (
    <Messages ns={["settings", "account", "auth", "uploads"]}>
      <main id="main" className="mx-auto flex max-w-3xl flex-col gap-5 p-5">
        <h1 className="text-xl font-semibold">{t("title")}</h1>
        <Suspense fallback={<CardSkeleton />}>
          <SettingsBody />
        </Suspense>
      </main>
    </Messages>
  );
};

export default SettingsPage;
