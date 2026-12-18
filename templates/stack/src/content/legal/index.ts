/**
 * @file index.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The legal templates, by slug. Listed by hand so the bundler sees each import. The sub-processors page is built from config, not a template.
 * @whererun [SERVER]
 */

import type { MDXContent } from "mdx/types";

/** A legal template module. */
export type LegalModule = { default: MDXContent };

/** Templates by slug. */
export const LEGAL_DOCS: Record<string, () => Promise<LegalModule>> = {
  terms: () => import("./terms.mdx"),
  privacy: () => import("./privacy.mdx"),
  cookies: () => import("./cookies.mdx"),
  dmca: () => import("./dmca.mdx"),
  refunds: () => import("./refunds.mdx"),
};
