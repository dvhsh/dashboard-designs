/**
 * @file mdx-components.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Maps MDX tags in help pages to the app's own components (src/components/mdx/). The
 *   help route passes h2 and h3 per render (headingComponents) so ids stay unique per page.
 * @whererun [SHARED]
 */

import type { MDXComponents } from "mdx/types";
import { Callout } from "@/components/mdx/callout";
import { CodeBlock } from "@/components/mdx/code-block";
import { InlineCode } from "@/components/mdx/inline-code";
import { Kbd } from "@/components/mdx/kbd";
import { MdxLink } from "@/components/mdx/mdx-link";
import { ScrollTable } from "@/components/mdx/scroll-table";
import { Steps } from "@/components/mdx/steps";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

/** A help page's h1 is its meta.title; a `#` heading in the body is a mistake. */
const NoH1 = (): never => {
  throw new Error("Help pages start at h2; the title comes from meta.");
};

const COMPONENTS: MDXComponents = {
  h1: NoH1,
  pre: CodeBlock,
  code: InlineCode,
  a: MdxLink,
  table: ScrollTable,
  thead: TableHeader,
  tbody: TableBody,
  tr: TableRow,
  th: TableHead,
  td: TableCell,
  Callout,
  Kbd,
  Steps,
};

/** The components every MDX page renders with. */
export const useMDXComponents = (): MDXComponents => COMPONENTS;
