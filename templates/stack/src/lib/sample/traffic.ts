/**
 * @file traffic.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sample daily traffic for the overview chart: thirty days of visits and returning visitors, the same every load.
 * @whererun [SERVER]
 */

import type { ChartRow } from "@/lib/charts/series";

const DAY_MS = 86_400_000;
const START = Date.UTC(2026, 10, 18);

/** Thirty days of `{ day, visits, returning }`, with a weekly rhythm and a slow climb. */
export const getTraffic = async (): Promise<ChartRow[]> =>
  Array.from({ length: 30 }, (_, i) => {
    const weekday = new Date(START + i * DAY_MS).getUTCDay();
    const weekend = weekday === 0 || weekday === 6;
    const visits = Math.round((1200 + i * 18) * (weekend ? 0.62 : 1) + ((i * 37) % 90));
    return {
      day: new Date(START + i * DAY_MS).toISOString().slice(0, 10),
      visits,
      returning: Math.round(visits * 0.42 + ((i * 13) % 40)),
    };
  });
