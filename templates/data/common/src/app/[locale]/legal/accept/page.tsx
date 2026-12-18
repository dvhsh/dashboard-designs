/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Accept changed terms before going on (legal mode).
 * @whererun [SERVER]
 */

import { notFound } from "next/navigation";
import { useTranslations } from "next-intl";
import { AcceptTerms } from "@/components/legal/accept-terms";
import { Card } from "@/components/shared/card";
import { titled } from "@/i18n/metadata";
import { Messages } from "@/i18n/provider";
import { env } from "@/lib/env";
import { legalConfig } from "@/lib/legal/config";

export const generateMetadata = titled("account.acceptTerms.title");

/** The page; 404 while legal mode is off. */
const AcceptPage = () => {
  const t = useTranslations("account.acceptTerms");
  const config = legalConfig(env);
  if (!config) notFound();
  return (
    <Messages ns={["account", "auth"]}>
      <main id="main" className="mx-auto flex max-w-xl flex-col gap-5 p-5">
        <h1 className="text-xl font-semibold">{t("title")}</h1>
        <Card>
          <AcceptTerms minAge={config.minAge} />
        </Card>
      </main>
    </Messages>
  );
};

export default AcceptPage;
