/**
 * @file stats.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sample overview stats. Plain on purpose: the stack builds on both targets, and the
 *   Cloudflare target turns Cache Components off, where the cache directive fails the build. On
 *   Coolify, cache a shared read like this with the directive and cacheLife (dashboard-performance).
 * @whererun [SERVER]
 */

export type Stat = {
  label: string;
  value: number;
  decimals: number;
  suffix: string;
  change: string;
};

/** The overview's three stats. */
export const getStats = async (): Promise<Stat[]> => [
  { label: "Active users", value: 1204, decimals: 0, suffix: "", change: "+4.2%" },
  { label: "Requests today", value: 38910, decimals: 0, suffix: "", change: "+1.1%" },
  { label: "Error rate", value: 0.12, decimals: 2, suffix: "%", change: "-0.03%" },
];
