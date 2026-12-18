/**
 * @file not-found.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description 404: says what happened and offers the way back.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

/** The page title, in the page's locale. */
export const generateMetadata = async (): Promise<Metadata> => ({
  title: (await getTranslations("feedback.notFound"))("title"),
});

/** Shown for unknown routes and notFound() calls. */
const NotFound = () => {
  const t = useTranslations("feedback.notFound");
  return (
    <main
      id="main"
      className="flex min-h-svh flex-col items-center justify-center gap-4 p-4 text-center"
    >
      <p className="text-muted-fg text-sm">404</p>
      <h1 className="text-xl font-semibold">{t("title")}</h1>
      <p className="text-muted-fg max-w-sm">{t("body")}</p>
      <Link
        href="/overview"
        className="bg-accent text-accent-fg concentric px-4 py-2 text-sm font-medium"
      >
        {t("home")}
      </Link>
    </main>
  );
};

export default NotFound;
