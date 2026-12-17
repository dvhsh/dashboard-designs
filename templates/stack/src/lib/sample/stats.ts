/**
 * @file stats.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sample overview stats, cached on the server: repeat visits get the cached copy at
 *   once while Next refreshes it in the background.
 * @whererun [SERVER]
 */

import { cacheLife } from "next/cache";

export type Stat = {
  label: string;
  value: number;
  decimals: number;
  suffix: string;
  change: string;
};

/** The overview's three stats; cached for minutes. */
export const getStats = async (): Promise<Stat[]> => {
  "use cache";
  cacheLife("minutes");
  return [
    { label: "Active users", value: 1204, decimals: 0, suffix: "", change: "+4.2%" },
    { label: "Requests today", value: 38910, decimals: 0, suffix: "", change: "+1.1%" },
    { label: "Error rate", value: 0.12, decimals: 2, suffix: "%", change: "-0.03%" },
  ];
};
