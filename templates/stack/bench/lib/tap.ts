/**
 * @file tap.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tap target rule for the mobile bench, matching the touch rule in theme.css: controls 44 px, checkboxes and radios 24 px (WCAG 2.5.8), links inside text exempt.
 * @whererun [SERVER]
 */

import { TAP_TARGET_PX } from "@/constants/mobile";

/** Smallest checkbox or radio, in px (WCAG 2.5.8). */
export const TAP_TARGET_SMALL_PX = 24;

/** A control as measured in the page. */
export type TapCandidate = {
  kind: "button" | "link" | "field" | "checkbox";
  inText: boolean;
  width: number;
  height: number;
};

/**
 * Why a control is too small to tap, or null when it is fine.
 * @param c The measured control.
 */
export const tapFinding = (c: TapCandidate): string | null => {
  if (c.kind === "link" && c.inText) return null;
  const min = c.kind === "checkbox" ? TAP_TARGET_SMALL_PX : TAP_TARGET_PX;
  return c.width < min || c.height < min
    ? `tap target ${Math.round(c.width)}x${Math.round(c.height)} < ${min}`
    : null;
};

/** A target as measured on desktop. */
export type TargetRect = {
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  inline: boolean;
};

/**
 * Desktop target size (WCAG 2.5.8): a target under 24x24 passes only when a 24 px circle on its
 * centre meets no other target's box and no other undersized target's circle. Links inside text, and targets with no area
 * (nothing on screen to hit), are exempt.
 * @param rects Targets in the page.
 */
export const spacingFindings = (rects: TargetRect[]): string[] => {
  const small = rects.filter(
    (r) =>
      !r.inline && r.w > 0 && r.h > 0 && (r.w < TAP_TARGET_SMALL_PX || r.h < TAP_TARGET_SMALL_PX),
  );
  const centre = (r: TargetRect) => [r.x + r.w / 2, r.y + r.h / 2] as const;
  const others = rects.filter((r) => r.w > 0 && r.h > 0);
  const radius = TAP_TARGET_SMALL_PX / 2;
  /** Distance from a point to a box (0 inside it). */
  const toBox = ([px, py]: readonly [number, number], b: TargetRect) =>
    Math.hypot(Math.max(b.x - px, 0, px - (b.x + b.w)), Math.max(b.y - py, 0, py - (b.y + b.h)));
  return small
    .filter((r) =>
      others.some((o) => {
        if (o === r) return false;
        const c = centre(r);
        if (small.includes(o)) {
          const [bx, by] = centre(o);
          return Math.hypot(c[0] - bx, c[1] - by) < TAP_TARGET_SMALL_PX;
        }
        return toBox(c, o) < radius;
      }),
    )
    .map((r) => `target-size: ${r.label} ${Math.round(r.w)}x${Math.round(r.h)}`);
};
