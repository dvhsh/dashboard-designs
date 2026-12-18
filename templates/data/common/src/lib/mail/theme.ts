/**
 * @file theme.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The theme's light colours as hex, for email clients (they read no CSS variables).
 * A test holds each value to the light half of the same token in src/app/theme.css.
 * @whererun [SERVER]
 */

import { type Oklch, oklchToSrgb, parseOklch } from "@/lib/charts/contrast";

/**
 * Light-mode values copied from src/app/theme.css. Change both together. Mail clients drop alpha,
 * so a translucent token is written solid, as it looks over `surface-1` (the card).
 */
export const MAIL_TOKENS = {
  "surface-0": "oklch(0.985 0.002 265)",
  "surface-1": "oklch(1 0 0)",
  "dominant-fg": "oklch(0.21 0.01 265)",
  "muted-fg": "oklch(0.5 0.01 265)",
  border: "oklch(0.92 0.002 265)",
  accent: "oklch(0.55 0.2 265)",
  "accent-fg": "oklch(0.99 0 0)",
} as const;

/** A token name. */
export type MailToken = keyof typeof MAIL_TOKENS;

const channel = (c: number): string =>
  Math.round(Math.min(1, Math.max(0, c)) * 255)
    .toString(16)
    .padStart(2, "0");

/**
 * An oklch colour as `#rrggbb`, clamped to sRGB.
 * @param color Lightness, chroma, hue.
 */
export const toHex = (color: Oklch): string => `#${oklchToSrgb(color).map(channel).join("")}`;

/** Every mail token as hex. */
export const MAIL_COLORS = Object.fromEntries(
  Object.entries(MAIL_TOKENS).map(([name, value]) => [name, toHex(parseOklch(value))]),
) as Record<MailToken, string>;

/** System fonts: email clients load no web fonts reliably. */
export const MAIL_FONT =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
