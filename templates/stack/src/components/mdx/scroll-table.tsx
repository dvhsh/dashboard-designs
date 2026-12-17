/**
 * @file scroll-table.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tables in help pages, inside a scroll container keyboard users can reach.
 * @whererun [SHARED]
 */

import type { ComponentProps } from "react";

/**
 * Replaces MDX's `table`.
 * @param props `table` props.
 */
export const ScrollTable = (props: ComponentProps<"table">) => (
  <section
    className="my-4 overflow-x-auto"
    // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must take focus to scroll by keyboard
    tabIndex={0}
    aria-label="Table"
  >
    <table
      className="[&_td]:border-border w-full text-left text-sm [&_td]:border-t [&_td]:p-2 [&_th]:p-2"
      {...props}
    />
  </section>
);
