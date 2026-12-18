/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The legal pages in SaaS legal mode: templates filled from the LEGAL_* env, the sub-processor list built from config, and the cookie controls. Every page is 404 while legal mode is off.
 * @whererun [SERVER]
 */

import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { InlineNotice } from "@/components/shared/inline-notice";
import { ConsentControls } from "@/components/shared/legal/consent-controls";
import { SubprocessorList } from "@/components/shared/legal/subprocessor-list";
import { LEGAL_DOCS } from "@/content/legal";
import { Messages } from "@/i18n/provider";
import { env } from "@/lib/env";
import { legalConfig, legalPage } from "@/lib/legal/config";

/** The page title: the document's name, or the legal section's while legal mode is off. */
export const generateMetadata = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const t = await getTranslations("legal");
  const page = legalPage((await params).slug, legalConfig(env));
  return { title: page ? t(`titles.${page}`) : t("links.label") };
};

/** One legal page. */
const LegalPage = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const { slug } = await params;
  const config = legalConfig(env);
  const page = legalPage(slug, config);
  if (!page || !config) notFound();
  const t = await getTranslations("legal");
  const format = await getFormatter();
  const load = Object.hasOwn(LEGAL_DOCS, page) ? LEGAL_DOCS[page] : undefined;
  const Doc = load ? (await load()).default : null;
  const fill = {
    Company: () => config.company,
    Contact: () => config.contact,
    DmcaContact: () => config.dmcaContact,
    Address: () => config.address ?? "",
    MinAge: () => String(config.minAge),
    RefundDays: () => String(config.refundDays),
  };
  return (
    <Messages ns={["legal"]}>
      <main id="main" className="mx-auto flex max-w-prose flex-col gap-4 p-6">
        <h1 className="text-2xl font-semibold">{t(`titles.${page}`)}</h1>
        <p className="text-muted-fg text-sm">
          {t("effective", {
            date: format.dateTime(new Date(`${config.version}T00:00:00Z`), {
              dateStyle: "long",
              timeZone: "UTC",
            }),
          })}
        </p>
        {env.NODE_ENV === "production" ? null : (
          <InlineNotice tone="warning" title={t("devNotice")} />
        )}
        <div className="prose flex flex-col gap-3">
          {Doc ? <Doc components={fill} /> : <SubprocessorList />}
        </div>
        {page === "cookies" ? <ConsentControls /> : null}
      </main>
    </Messages>
  );
};

export default LegalPage;
