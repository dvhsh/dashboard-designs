/**
 * @file offset-pager.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Numbered pager for ?page= lists: Prev, a window of page numbers with gaps, Next. Links keep every other param and warm the next page on hover.
 * @whererun [CLIENT]
 */

"use client";

import type { FetchQueryOptions } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { PrefetchLink } from "@/components/shared/prefetch-link";
import { usePathname } from "@/i18n/navigation";
import { pageHref } from "@/lib/data-views/page-href";
import { pageWindow } from "@/lib/data-views/page-window";

const LINK =
  "rounded-2 inline-flex items-center justify-center border px-3 py-2 text-sm tabular-nums";

/**
 * Renders nothing for a single page.
 * @param props.page The current page.
 * @param props.total Rows across all pages.
 * @param props.size Rows per page.
 * @param props.queryFor The query a page link warms on hover, so the page shows from cache.
 */
export const OffsetPager = ({
  page,
  total,
  size,
  queryFor,
}: {
  page: number;
  total: number;
  size: number;
  queryFor?: (page: number) => FetchQueryOptions;
}) => {
  const pathname = usePathname();
  const t = useTranslations("shell.pager");
  const params = useSearchParams();
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages <= 1) return null;
  const current = Math.min(Math.max(1, page), pages);
  const link = (p: number, label: string, extra = {}) => (
    <PrefetchLink
      key={label}
      href={pageHref(pathname, params, { page: p === 1 ? null : String(p) })}
      query={queryFor?.(p)}
      scroll={false}
      className={LINK}
      {...extra}
    >
      {label}
    </PrefetchLink>
  );
  return (
    <nav aria-label={t("label")} className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-muted-fg text-sm tabular-nums">
        {t("position", { current, pages })}
      </span>
      <div className="flex flex-wrap items-center gap-1">
        {current > 1 && link(current - 1, t("prev"), { "aria-label": t("previousPage") })}
        {pageWindow(current, pages).map((p, i) =>
          p === "gap" ? (
            // biome-ignore lint/suspicious/noArrayIndexKey: at most two gaps, fixed by position.
            <span key={`gap-${i}`} aria-hidden="true" className="text-muted-fg px-2">
              …
            </span>
          ) : p === current ? (
            <span key={p} aria-current="page" className={`${LINK} bg-accent text-accent-fg`}>
              {p}
            </span>
          ) : (
            link(p, String(p), { "aria-label": t("page", { page: p }) })
          ),
        )}
        {current < pages && link(current + 1, t("next"), { "aria-label": t("nextPage") })}
      </div>
    </nav>
  );
};
