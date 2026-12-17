/**
 * @file charts.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Chart limits: how many series one chart may carry and the default heights.
 * @whererun [SHARED]
 */

/** Most series one chart carries; past it group the rest as "Other" or draw small multiples. */
export const CHART_SERIES_MAX = 6;

/** Default chart plot height in px; the skeleton and empty state keep it so nothing shifts. */
export const CHART_HEIGHT = 240;

/** Sparkline height in px. */
export const SPARKLINE_HEIGHT = 28;

/**
 * Line and area dash per series index, so series differ by more than colour (WCAG 1.4.1) and
 * stay apart in forced colors, where every stroke turns one colour. The first is solid.
 */
export const SERIES_DASH = ["", "6 3", "2 3", "8 3 2 3", "4 4", "1 2"] as const;
