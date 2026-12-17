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
import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { queryKeys } from "@/lib/query/keys";
import { fetchSearch } from "@/lib/query/search";
import { useDebouncedValue } from "./use-debounced-value";
import { VirtualList } from "./virtual-list";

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
      <Label htmlFor={id}>Search</Label>
      <Input id={id} type="search" value={text} onChange={(e) => setText(e.target.value)} />
      {q && data?.length === 0 && <p className="text-muted-fg text-sm">No results</p>}
      {data && data.length > 0 && (
        <VirtualList
          items={data}
          getKey={(item) => item.id}
          renderItem={(item) => <p className="py-2 text-sm">{item.title}</p>}
          label="Search results"
        />
      )}
    </div>
  );
};
