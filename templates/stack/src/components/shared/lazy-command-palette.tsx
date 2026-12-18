/**
 * @file lazy-command-palette.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The command palette and the shortcut sheet, loaded after the page, outside the first load: cmdk and its dialog (about 18 KB gz) are not needed until someone opens one, a moment later at the earliest.
 * @whererun [CLIENT]
 */

"use client";

import dynamic from "next/dynamic";

/** The palette, split from every route's first load. */
export const LazyCommandPalette = dynamic(
  () => import("@/components/shared/command-palette").then((m) => m.CommandPalette),
  { ssr: false },
);

/** The ? shortcut sheet, split from every route's first load for the same reason. */
export const LazyShortcutSheet = dynamic(
  () => import("@/components/shared/shortcut-sheet").then((m) => m.ShortcutSheet),
  { ssr: false },
);
