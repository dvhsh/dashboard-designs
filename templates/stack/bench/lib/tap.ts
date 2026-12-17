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
