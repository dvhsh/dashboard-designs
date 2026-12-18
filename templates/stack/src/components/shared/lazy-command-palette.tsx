/**
 * @file lazy-command-palette.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The command palette loaded after the page, outside the first load: cmdk and its dialog are not needed until someone opens it, a moment later at the earliest.
 * @whererun [CLIENT]
 */

"use client";

import dynamic from "next/dynamic";

/** The palette, split from every route's first load. */
export const LazyCommandPalette = dynamic(
  () => import("@/components/shared/command-palette").then((m) => m.CommandPalette),
  { ssr: false },
);
