/**
 * @file providers.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Record search for the command palette. Each record type registers one provider; runProviders asks them all at once, keeps the first five results of each, and drops any that fail.
 * @whererun [SERVER]
 */

import { PALETTE_RESULTS_PER_KIND } from "@/constants/commands";
import { searchSample } from "@/lib/sample/search-data";

/** One record the palette can open. */
export type CommandResult = { id: string; label: string; href: string; hint?: string };

/** Searches one record type. It must stop when `signal` aborts. */
export type SearchProvider = {
  kind: string;
  title: string;
  search: (q: string, signal: AbortSignal) => Promise<CommandResult[]>;
};

/** One provider's results, as the palette shows them. */
export type ResultGroup = { kind: string; title: string; results: CommandResult[] };

/** Every record type the palette searches. Add a provider per type. */
export const searchProviders: SearchProvider[] = [
  {
    kind: "sample",
    title: "Records",
    search: async (q, signal) =>
      searchSample(q, signal)
        .slice(0, PALETTE_RESULTS_PER_KIND)
        .map((item) => ({ id: item.id, label: item.title, href: `/overview?item=${item.id}` })),
  },
];

/**
 * Asks every provider in parallel. A failing provider drops out; the rest still answer.
 * @param q Search text, trimmed.
 * @param signal The request's signal; once aborted the search rejects.
 * @param providers The providers to ask.
 */
export const runProviders = async (
  q: string,
  signal: AbortSignal,
  providers: SearchProvider[] = searchProviders,
): Promise<ResultGroup[]> => {
  const settled = await Promise.allSettled(providers.map((p) => p.search(q, signal)));
  signal.throwIfAborted();
  return providers.flatMap((p, i) => {
    const outcome = settled[i];
    if (outcome?.status !== "fulfilled" || outcome.value.length === 0) return [];
    return [
      { kind: p.kind, title: p.title, results: outcome.value.slice(0, PALETTE_RESULTS_PER_KIND) },
    ];
  });
};
