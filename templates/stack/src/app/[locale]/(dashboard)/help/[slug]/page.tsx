/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description One help page, compiled from src/content/help/<slug>.mdx at build time. The title
 *   is the page's meta; headings get fresh slugs on each render so their ids stay unique.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { headingComponents } from "@/components/mdx/heading";
import { SharedElement } from "@/components/shared/shared-element";
import { HELP_PAGES, helpPage } from "@/content/help/index";
import { Link } from "@/i18n/navigation";
import { sharedName } from "@/lib/ui/shared-name";

type Props = { params: Promise<{ slug: string }> };

/** Every help page is built ahead of time. */
export const generateStaticParams = () => Object.keys(HELP_PAGES).map((slug) => ({ slug }));

/** Title and description from the page's meta. */
export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const load = helpPage((await params).slug);
  if (!load) return {};
  const { meta } = await load();
  return { title: meta.title, description: meta.summary };
};

/** Renders one help page, or 404 for a slug not in the registry. */
const HelpArticle = async ({ params }: Props) => {
  const { slug } = await params;
  const load = helpPage(slug);
  if (!load) notFound();
  const { default: Body, meta } = await load();
  const t = await getTranslations("help");
  return (
    <main id="main" className="mx-auto flex max-w-3xl flex-col gap-3 p-5">
      <Link href={"/help"} className="text-muted-fg text-sm underline">
        {t("title")}
      </Link>
      {/* Help pages are written in English only; the chrome around them is translated. */}
      <article className="help-article" lang="en">
        <SharedElement name={sharedName("help", slug)}>
          <h1 className="w-fit text-2xl font-semibold">{meta.title}</h1>
        </SharedElement>
        <Body components={headingComponents((heading) => t("anchor", { heading }))} />
      </article>
    </main>
  );
};

export default HelpArticle;
