/**
 * @file fonts.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The body font, self-hosted by next/font: preloaded, shown with `swap`, and a local
 *   fallback resized to the font's metrics so the swap does not move text. theme.css reads it as
 *   --font-body.
 * @whererun [SERVER]
 */

import { Inter } from "next/font/google";

/** Inter, Latin subset. Apply `body.variable` to <html>. */
export const body = Inter({
  subsets: ["latin"],
  display: "swap",
  preload: true,
  adjustFontFallback: true,
  variable: "--font-body",
});
