/**
 * @file shared-name.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Names for shared-element transitions, usable on the server and the client, so a
 *   list and the page it opens build the same name.
 * @whererun [SHARED]
 */

/**
 * The shared-element name for an item: letters, digits and dashes only, as CSS idents need.
 * @param kind What the item is (`help`).
 * @param id Its id or slug.
 */
export const sharedName = (kind: string, id: string): string =>
  `${kind}-${id}`.replace(/[^a-zA-Z0-9-]/g, "-");
