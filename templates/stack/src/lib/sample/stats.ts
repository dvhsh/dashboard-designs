/**
 * @file stats.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sample overview stats. Plain on purpose: the stack builds on both targets, and the
 *   Cloudflare target turns Cache Components off, where the cache directive fails the build. On
 *   Coolify, cache a shared read like this with the directive and cacheLife (dashboard-performance).
 * @whererun [SERVER]
 */

import type { MessageKey } from "@/i18n/english";

export type Stat = {
  /** Message key of the stat's name. */
  label: MessageKey;
  value: number;
  decimals: number;
  suffix: string;
  change: string;
  /** The last fourteen days, oldest first, for the card's sparkline. */
  trend: number[];
};

/** The overview's three stats. */
export const getStats = async (): Promise<Stat[]> => [
  {
    label: "overview.stats.activeUsers",
    value: 1204,
    decimals: 0,
    suffix: "",
    change: "+4.2%",
    trend: [1101, 1120, 1098, 1135, 1150, 1142, 1160, 1158, 1171, 1169, 1180, 1188, 1195, 1204],
  },
  {
    label: "overview.stats.requests",
    value: 38910,
    decimals: 0,
    suffix: "",
    change: "+1.1%",
    trend: [
      38110, 38420, 37980, 38200, 38510, 38330, 38600, 38450, 38700, 38520, 38810, 38640, 38870,
      38910,
    ],
  },
  {
    label: "overview.stats.errorRate",
    value: 0.12,
    decimals: 2,
    suffix: "%",
    change: "-0.03%",
    trend: [0.16, 0.15, 0.17, 0.15, 0.14, 0.15, 0.14, 0.13, 0.14, 0.13, 0.13, 0.12, 0.13, 0.12],
  },
];
