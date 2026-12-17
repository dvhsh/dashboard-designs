/**
 * @file card.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A level-1 surface with a padded frame; children use concentric for their corners.
 * @whererun [SHARED]
 */

import type { ReactNode } from "react";
import { Surface } from "@/components/shared/surface";

/** Props for {@link Card}. */
export type CardProps = { className?: string; children?: ReactNode };

/**
 * A card: elevation 1, outer radius 28px, padding 16px. A child with `concentric` gets
 * radius 28 - 16 = 12px, so the corners stay parallel.
 */
export const Card = ({ className = "", children }: CardProps) => (
  <Surface level={1} className={`frame flex flex-col gap-3 ${className}`.trim()}>
    {children}
  </Surface>
);
