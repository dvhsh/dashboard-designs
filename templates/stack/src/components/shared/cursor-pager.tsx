/**
 * @file cursor-pager.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Start, Prev and Next for keyset (cursor) lists. Links keep every other param.
 * @whererun [CLIENT]
 */

"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { pageHref } from "@/lib/data-views/page-href";

const LINK = "rounded-2 inline-flex items-center border px-3 py-2 text-sm";

/**
 * Renders nothing on a first page with no next page.
 * @param props.nextCursor Cursor after the last row, or null at the end.
 * @param props.prevCursor Cursor before the first row, or null at the start.
 */
export const CursorPager = ({
  nextCursor,
  prevCursor,
}: {
  nextCursor: string | null;
  prevCursor: string | null;
}) => {
  const t = useTranslations("shell.pager");
  const pathname = usePathname();
  const params = useSearchParams();
  const first = !params.get("cursor") && !params.get("before");
  if (first && !nextCursor) return null;
  const href = (patch: Record<string, string | null>) =>
    pageHref(pathname, params, { cursor: null, before: null, ...patch });
  return (
    <nav aria-label={t("label")} className="flex flex-wrap items-center justify-end gap-1">
      {!first && (
        <Link href={href({})} scroll={false} className={LINK}>
          {t("start")}
        </Link>
      )}
      {prevCursor && (
        <Link href={href({ before: prevCursor })} scroll={false} className={LINK}>
          {t("prev")}
        </Link>
      )}
      {nextCursor && (
        <Link href={href({ cursor: nextCursor })} scroll={false} className={LINK}>
          {t("next")}
        </Link>
      )}
    </nav>
  );
};
