/**
 * @file surface.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A surface at one elevation level: its colour and three-layer shadow come from theme.css.
 * @whererun [SHARED]
 */

import type { ReactNode } from "react";

/** Elevation: 0 page, 1 card, 2 raised (menus, sticky bars), 3 popover and dialog. */
export type Level = 0 | 1 | 2 | 3;

const LEVELS: Record<Level, string> = {
  0: "surface-0",
  1: "surface-1",
  2: "surface-2",
  3: "surface-3",
};

/** Props for {@link Surface}. */
export type SurfaceProps = { level: Level; className?: string; children?: ReactNode };

/** A block at one elevation level. Layout classes come from the caller. */
export const Surface = ({ level, className = "", children }: SurfaceProps) => (
  <div className={`${LEVELS[level]} ${className}`.trim()}>{children}</div>
);
