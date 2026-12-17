/**
 * @file inline-code.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Inline code in help pages, as a small token-styled chip.
 * @whererun [SHARED]
 */

import type { ComponentProps } from "react";

/**
 * Replaces MDX's `code`. Inside a Shiki block the build sets a class, so the chip style is skipped.
 * @param props `code` props.
 */
export const InlineCode = ({ className, ...rest }: ComponentProps<"code">) =>
  className ? (
    <code className={className} {...rest} />
  ) : (
    <code className="bg-muted rounded-sm px-1 py-0.5 font-mono text-[0.9em]" {...rest} />
  );
