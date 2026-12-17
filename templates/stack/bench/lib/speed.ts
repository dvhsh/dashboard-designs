/**
 * @file speed.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Speed results and the regression gate against a committed baseline.
 * @whererun [SERVER]
 */

import { existsSync, readFileSync } from "node:fs";
import { SPEED_REGRESSION } from "@/constants/mobile";

/** What the speed bench times per route, each a median in ms. */
export const METRICS = ["ttfbCold", "ttfbWarm", "lcpCold", "lcpWarm", "clickToContent"] as const;

/** One timing. */
export type Metric = (typeof METRICS)[number];

/** Route to its median timings. */
export type SpeedResult = Record<string, Partial<Record<Metric, number>>>;

/**
 * Regressions of `latest` against `baseline`: a median worse by more than both the ratio and the
 * floor, or a baseline route the run did not measure. Routes new in the run pass.
 * @param latest This run.
 * @param baseline The committed baseline.
 * @param rule Ratio and floor; `SPEED_REGRESSION` by default.
 */
export const compareSpeed = (
  latest: SpeedResult,
  baseline: SpeedResult,
  rule: { ratio: number; floorMs: number } = SPEED_REGRESSION,
): string[] =>
  Object.entries(baseline).flatMap(([route, before]) => {
    const now = latest[route];
    if (!now) return [`${route}: in the baseline but not measured`];
    return METRICS.flatMap((metric) => {
      const was = before[metric];
      const is = now[metric];
      // A metric new in this run has nothing to compare against.
      if (was === undefined) return [];
      if (is === undefined) return [`${route} ${metric}: not measured`];
      const worse = is - was;
      return worse > rule.floorMs && worse > was * rule.ratio
        ? [`${route} ${metric}: ${Math.round(was)} ms -> ${Math.round(is)} ms`]
        : [];
    });
  });

/**
 * Reads a baseline file.
 * @param path JSON file path.
 * @returns The baseline, or null when there is none yet.
 */
export const loadBaseline = (path: string): SpeedResult | null =>
  existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as SpeedResult) : null;
