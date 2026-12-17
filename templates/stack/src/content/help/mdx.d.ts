/**
 * @file mdx.d.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Types for `.mdx` imports: the page component and its `meta` export. TypeScript 6
 *   loads no `@types/*` by default, so `@types/mdx` is not picked up on its own.
 * @whererun [SHARED]
 */

declare module "*.mdx" {
  import type { MDXProps } from "mdx/types";
  import type { JSX } from "react";

  /** Title, summary and list position of a help page. */
  export const meta: { title: string; summary: string; order: number };
  /** The compiled page. */
  const MDXContent: (props: MDXProps) => JSX.Element;
  export default MDXContent;
}
