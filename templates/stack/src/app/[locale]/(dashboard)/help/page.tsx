/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The help index: every page in src/content/help/, in order, with its summary.
 * @whererun [SERVER]
 */

import { getTranslations } from "next-intl/server";
import { SharedElement } from "@/components/shared/shared-element";
import { helpIndex } from "@/content/help/index";
import { titled } from "@/i18n/metadata";
import { Link } from "@/i18n/navigation";
import { sharedName } from "@/lib/ui/shared-name";

export const generateMetadata = titled("help.title");

/** Lists the help pages. */
const HelpPage = async () => {
  const pages = await helpIndex();
  const t = await getTranslations("help");
  return (
    <main id="main" className="mx-auto flex max-w-3xl flex-col gap-5 p-5">
      <h1 className="text-xl font-semibold">{t("title")}</h1>
      <ul className="flex flex-col gap-3" lang="en">
        {pages.map((page) => (
          <li key={page.slug} className="flex flex-col gap-1">
            <Link href={`/help/${page.slug}`} className="text-accent font-medium underline">
              <SharedElement name={sharedName("help", page.slug)}>
                <span>{page.title}</span>
              </SharedElement>
            </Link>
            <p className="text-muted-fg text-sm">{page.summary}</p>
          </li>
        ))}
      </ul>
    </main>
  );
};

export default HelpPage;
