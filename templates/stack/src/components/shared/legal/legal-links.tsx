/**
 * @file legal-links.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Footer links to the legal pages, shown only in SaaS legal mode.
 * @whererun [SERVER]
 */

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { env } from "@/lib/env";
import { legalConfig } from "@/lib/legal/config";

/** Terms, Privacy and Cookie settings; nothing when legal mode is off. */
export const LegalLinks = () => {
  const t = useTranslations("legal");
  if (!legalConfig(env)) return null;
  const pages = [
    { slug: "terms", label: t("links.terms") },
    { slug: "privacy", label: t("links.privacy") },
    { slug: "cookies", label: t("links.cookies") },
  ] as const;
  return (
    <nav aria-label={t("links.label")} className="flex flex-wrap gap-x-3 gap-y-1">
      {pages.map((p) => (
        <Link key={p.slug} href={`/legal/${p.slug}`} className="text-muted-fg">
          {p.label}
        </Link>
      ))}
    </nav>
  );
};
