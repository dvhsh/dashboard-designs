/**
 * @file shared-element.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Shared-element transition: the same `name` on a list item and on the page it opens
 *   lets the browser morph one into the other on navigation (React <ViewTransition>, the View
 *   Transitions API). Browsers without it, and reduced motion, just navigate.
 * @whererun [CLIENT]
 */

"use client";

import { type ReactNode, ViewTransition } from "react";

/**
 * Marks its child as the shared element called `name`. Use one name per page, unique per item
 * (`help-${slug}`), and wrap the same thing on both ends: a title and the page's heading.
 * @param props.name The shared name.
 * @param props.children One element.
 */
export const SharedElement = ({ name, children }: { name: string; children: ReactNode }) => (
  <ViewTransition name={name}>{children}</ViewTransition>
);

/** The shared-element name for an item: letters, digits and dashes only, as CSS idents need. */
export const sharedName = (kind: string, id: string): string =>
  `${kind}-${id}`.replace(/[^a-zA-Z0-9-]/g, "-");
