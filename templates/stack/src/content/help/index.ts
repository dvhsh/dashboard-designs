/**
 * @file index.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Every help page, by slug. Listed by hand so the bundler sees each import; the mdx-registry rule fails a file missing here or an entry with no file.
 * @whererun [SERVER]
 */

import type { MDXContent } from "mdx/types";

/** A help page's own description, exported from its .mdx as `meta`. */
export type HelpMeta = { title: string; summary: string; order: number };

/** A compiled help page. */
export type HelpModule = { default: MDXContent; meta: HelpMeta };

/** Slug to page loader. Add one line per new `.mdx` file. */
export const HELP_PAGES: Record<string, () => Promise<HelpModule>> = {
  "getting-started": () => import("./getting-started.mdx"),
  "keyboard-shortcuts": () => import("./keyboard-shortcuts.mdx"),
};

/**
 * The loader for a slug, or null. Own keys only, so `__proto__` and friends are not pages.
 * @param slug From the URL.
 */
export const helpPage = (slug: string): (() => Promise<HelpModule>) | null =>
  Object.hasOwn(HELP_PAGES, slug) ? (HELP_PAGES[slug] ?? null) : null;

/**
 * Help entries in list order: `order`, then title.
 * @param entries Meta with slugs.
 */
export const sortHelp = <T extends HelpMeta>(entries: T[]): T[] =>
  [...entries].sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));

/** Every page's meta with its slug, in list order. */
export const helpIndex = async (): Promise<Array<HelpMeta & { slug: string }>> =>
  sortHelp(
    await Promise.all(
      Object.entries(HELP_PAGES).map(async ([slug, load]) => ({ slug, ...(await load()).meta })),
    ),
  );
