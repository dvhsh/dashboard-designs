/**
 * @file providers.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Record search for the command palette. Each record type registers one provider; runProviders asks them all at once, keeps the first five results of each, and drops any that fail.
 * @whererun [SERVER]
 */

import { PALETTE_RESULTS_PER_KIND, PROVIDER_TIMEOUT_MS } from "@/constants/commands";
import type { MessageKey } from "@/i18n/english";
import { searchSample } from "@/lib/sample/search-data";

/** One record the palette can open. */
export type CommandResult = { id: string; label: string; href: string; hint?: string };

/** Searches one record type. It must stop when `signal` aborts. */
export type SearchProvider = {
  kind: string;
  /** Message key of the group heading; the palette translates it. */
  title: MessageKey;
  search: (q: string, signal: AbortSignal) => Promise<CommandResult[]>;
};

/** One provider's results, as the palette shows them. */
export type ResultGroup = { kind: string; title: MessageKey; results: CommandResult[] };

/** Every record type the palette searches. Add a provider per type. */
export const searchProviders: SearchProvider[] = [
  {
    kind: "sample",
    title: "nav.records",
    search: async (q, signal) =>
      searchSample(q, signal)
        .slice(0, PALETTE_RESULTS_PER_KIND)
        .map((item) => ({ id: item.id, label: item.title, href: `/overview?item=${item.id}` })),
  },
];

/**
 * One provider's answer, or a rejection once its signal aborts, even if it ignores the signal.
 * @param provider The provider.
 * @param q Search text.
 * @param signal Aborts on the request's cancellation or the provider's timeout.
 */
const ask = (provider: SearchProvider, q: string, signal: AbortSignal): Promise<CommandResult[]> =>
  new Promise((resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    provider.search(q, signal).then(resolve, reject);
  });

/**
 * Asks every provider in parallel. A provider that fails or takes longer than `timeoutMs` drops
 * out; the rest still answer.
 * @param q Search text, trimmed.
 * @param signal The request's signal; once aborted the search rejects.
 * @param providers The providers to ask.
 * @param timeoutMs How long each provider gets.
 */
export const runProviders = async (
  q: string,
  signal: AbortSignal,
  providers: SearchProvider[] = searchProviders,
  timeoutMs: number = PROVIDER_TIMEOUT_MS,
): Promise<ResultGroup[]> => {
  const settled = await Promise.allSettled(
    providers.map((p) => ask(p, q, AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]))),
  );
  signal.throwIfAborted();
  return providers.flatMap((p, i) => {
    const outcome = settled[i];
    if (outcome?.status !== "fulfilled" || outcome.value.length === 0) return [];
    return [
      { kind: p.kind, title: p.title, results: outcome.value.slice(0, PALETTE_RESULTS_PER_KIND) },
    ];
  });
};
