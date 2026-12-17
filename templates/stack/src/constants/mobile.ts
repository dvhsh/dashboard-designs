/**
 * @file mobile.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Mobile limits: tap target size, the shell breakpoint, sheet drag-to-close thresholds, and the bench's screen sizes and speed gate.
 * @whererun [SHARED]
 */

/** Smallest tap target on touch screens, in CSS px (WCAG 2.5.5, Apple HIG). */
export const TAP_TARGET_PX = 44;

/** Width at which the shell shows the sidebar instead of the menu drawer (Tailwind `lg`). */
export const SHELL_WIDE_PX = 1024;

/** A bottom sheet dragged down further than this, in px, closes on release. */
export const SHEET_DISMISS_OFFSET = 96;

/** A bottom sheet flung down faster than this, in px/s, closes on release. */
export const SHEET_DISMISS_VELOCITY = 500;

/** One screen the bench renders every route at. */
export type BenchSize = {
  name: "phone" | "tablet" | "desktop";
  width: number;
  height: number;
  dpr: number;
  touch: boolean;
};

/** Phone, tablet and desktop, as the bench sees them. */
export const BENCH_SIZES: BenchSize[] = [
  { name: "phone", width: 393, height: 852, dpr: 2, touch: true },
  { name: "tablet", width: 768, height: 1024, dpr: 1, touch: true },
  { name: "desktop", width: 1440, height: 900, dpr: 1, touch: false },
];

/** Loads per route per metric; the speed bench compares medians. */
export const SPEED_RUNS = 5;

/** A speed median regresses when it is worse by more than both the ratio and the floor. */
export const SPEED_REGRESSION = { ratio: 0.15, floorMs: 25 };
