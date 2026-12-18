/**
 * @file search-box.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Search as you type: waits for a pause, cancels the request a newer query
 *   replaces, keeps the last results on screen while the next ones load, and windows long results.
 * @whererun [CLIENT]
 */

"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useEffect, useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { announce } from "@/lib/feedback/announce";
import { queryKeys } from "@/lib/query/keys";
import { fetchSearch } from "@/lib/query/search";
import { useDebouncedValue } from "./use-debounced-value";
import { VirtualList } from "./virtual-list";

/** A labelled search field with its results below. */
export const SearchBox = () => {
  const t = useTranslations("shell.search");
  const [text, setText] = useState("");
  const q = useDebouncedValue(text.trim());
  const id = useId();
  const { data, isFetching, isError } = useQuery({
    queryKey: queryKeys.search(q),
    queryFn: ({ signal }) => fetchSearch(q, signal),
    enabled: q.length > 0,
    placeholderData: keepPreviousData,
  });
  // Only the current text's results: a cleared box keeps no stale list.
  const results = q ? data : undefined;
  const status = results ? t("count", { count: results.length }) : "";
  useEffect(() => (status ? announce(status) : undefined), [status]);
  return (
    <div className="flex flex-col gap-3">
      <Label htmlFor={id}>{t("label")}</Label>
      <Input id={id} type="search" value={text} onChange={(e) => setText(e.target.value)} />
      {q && isError && (
        <p role="alert" className="text-danger text-sm">
          {t("failed")}
        </p>
      )}
      {results?.length === 0 && <p className="text-muted-fg text-sm">{t("empty")}</p>}
      {results && results.length > 0 && (
        <div aria-busy={isFetching}>
          <VirtualList
            items={results}
            getKey={(item) => item.id}
            renderItem={(item) => <p className="py-2 text-sm">{item.title}</p>}
            label={t("results")}
          />
        </div>
      )}
    </div>
  );
};
