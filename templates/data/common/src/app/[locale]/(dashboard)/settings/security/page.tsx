/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Security: change password, signed-in devices, API keys.
 * @whererun [SERVER]
 */

import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { SecurityBody } from "@/components/settings/security-body";
import { CardSkeleton } from "@/components/shared/card-skeleton";
import { titled } from "@/i18n/metadata";
import { Messages } from "@/i18n/provider";

export const generateMetadata = titled("settings.security");

/** The security page. */
const SecurityPage = () => {
  const t = useTranslations("settings");
  return (
    <Messages ns={["settings", "account", "auth"]}>
      <main id="main" className="mx-auto flex max-w-3xl flex-col gap-5 p-5">
        <h1 className="text-xl font-semibold">{t("security")}</h1>
        <Suspense fallback={<CardSkeleton />}>
          <SecurityBody />
        </Suspense>
      </main>
    </Messages>
  );
};

export default SecurityPage;
