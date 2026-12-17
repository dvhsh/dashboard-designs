/**
 * @file table.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Table primitives. With `stack`, rows become cards below 640px and each cell shows its column label (data-label).
 * @whererun [SHARED]
 */

import type { ComponentProps } from "react";

/** A full-width table; `stack` turns rows into labelled cards on phones. */
export const Table = ({
  className = "",
  stack = true,
  ...props
}: ComponentProps<"table"> & { stack?: boolean }) => (
  <table
    data-stack={stack || undefined}
    className={`w-full border-collapse text-sm ${stack ? "max-sm:block" : ""} ${className}`}
    {...props}
  />
);

/** Header row group; hidden on phones when stacked (each cell carries its label instead). */
export const TableHeader = ({ className = "", ...props }: ComponentProps<"thead">) => (
  <thead className={`text-muted-fg in-data-stack:max-sm:hidden ${className}`} {...props} />
);

/** Body row group. */
export const TableBody = ({ className = "", ...props }: ComponentProps<"tbody">) => (
  <tbody className={`in-data-stack:max-sm:block ${className}`} {...props} />
);

/** A row; a card with a gap below it on phones when stacked. */
export const TableRow = ({ className = "", ...props }: ComponentProps<"tr">) => (
  <tr
    className={`in-data-stack:max-sm:rounded-2 border-b in-data-stack:max-sm:mb-3 in-data-stack:max-sm:block in-data-stack:max-sm:border in-data-stack:max-sm:p-3 ${className}`}
    {...props}
  />
);

/** A header cell. */
export const TableHead = ({ className = "", ...props }: ComponentProps<"th">) => (
  <th className={`px-3 py-2 text-start font-medium ${className}`} {...props} />
);

/** A body cell; set `data-label` so the stacked layout can caption it. */
export const TableCell = ({ className = "", ...props }: ComponentProps<"td">) => (
  <td
    className={`cell-label px-3 py-2 in-data-stack:max-sm:flex in-data-stack:max-sm:justify-between in-data-stack:max-sm:gap-3 in-data-stack:max-sm:px-0 in-data-stack:max-sm:py-1 ${className}`}
    {...props}
  />
);

/** The table's accessible name, visually hidden. */
export const TableCaption = ({ className = "", ...props }: ComponentProps<"caption">) => (
  <caption className={`sr-only ${className}`} {...props} />
);
