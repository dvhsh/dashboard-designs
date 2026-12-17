/**
 * @file search-box.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Search as you type: waits for a pause, cancels the request a newer query
 *   replaces, and keeps the last results on screen while the next ones load.
 * @whererun [CLIENT]
 */

"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { queryKeys } from "@/lib/query/keys";
import { fetchSearch } from "@/lib/query/search";
import { useDebouncedValue } from "./use-debounced-value";

/** A labelled search field with its results below. */
export const SearchBox = () => {
  const [text, setText] = useState("");
  const q = useDebouncedValue(text.trim());
  const id = useId();
  const { data, isFetching } = useQuery({
    queryKey: queryKeys.search(q),
    queryFn: ({ signal }) => fetchSearch(q, signal),
    enabled: q.length > 0,
    placeholderData: keepPreviousData,
  });
  return (
    <div className="flex flex-col gap-3" aria-busy={isFetching}>
      <label htmlFor={id} className="text-sm text-muted-fg">
        Search
      </label>
      <input
        id={id}
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="rounded-2 border bg-surface-1 px-3 py-2 text-base"
      />
      {q && data?.length === 0 && <p className="text-sm text-muted-fg">No results</p>}
      {data && data.length > 0 && (
        <ul aria-label="Search results" className="flex flex-col">
          {data.map((item) => (
            <li key={item.id} className="py-2 text-sm">
              {item.title}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
