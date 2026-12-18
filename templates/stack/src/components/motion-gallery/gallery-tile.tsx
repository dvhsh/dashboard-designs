/**
 * @file gallery-tile.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description One gallery tile: the component's name, when to use it, and a live demo.
 *   i18n-ignore-file: dev-only gallery behind MOTION_GALLERY; its demo copy stays English.
 * @whererun [SHARED]
 */

import type { ReactNode } from "react";
import { GALLERY_ENTRIES } from "./entries";

/**
 * A labelled demo.
 * @param props.name Component name, as in GALLERY_ENTRIES.
 * @param props.children The live demo.
 */
export const GalleryTile = ({ name, children }: { name: string; children: ReactNode }) => {
  const entry = GALLERY_ENTRIES.find((e) => e.name === name);
  return (
    <figure className="surface-1 frame flex flex-col gap-3">
      <div className="flex min-h-7 flex-wrap items-center gap-3">{children}</div>
      <figcaption className="text-sm">
        <span className="font-medium">{name}</span>
        <span className="text-muted-fg"> · {entry?.use}</span>
      </figcaption>
    </figure>
  );
};
