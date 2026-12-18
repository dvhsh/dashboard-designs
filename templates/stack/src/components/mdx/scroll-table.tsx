/**
 * @file scroll-table.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Tables in help pages, inside a scroll container keyboard users can reach.
 * @whererun [SHARED]
 */

import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";
import { Table } from "@/components/ui/table";

/**
 * Replaces MDX's `table`: the ui Table, unstacked, inside a scroll region. The mdx-components map
 * sends thead, tbody, tr, th and td to the ui primitives too.
 * @param props `table` props.
 */
export const ScrollTable = (props: ComponentProps<"table">) => {
  const t = useTranslations("help");
  return (
    <section
      className="my-4 overflow-x-auto"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must take focus to scroll by keyboard
      tabIndex={0}
      aria-label={t("table")}
    >
      <Table stack={false} {...props} />
    </section>
  );
};
