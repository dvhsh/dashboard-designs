/**
 * @file table-skeleton.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A table-shaped skeleton: the same rows and cells as DataTable, so nothing moves when data arrives.
 * @whererun [SHARED]
 */

import { Skeleton } from "@/components/shared/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/**
 * Skeleton rows inside the real table primitives.
 * @param props.rows Rows to draw (match the page size).
 * @param props.columns Columns to draw.
 */
export const TableSkeleton = ({ rows, columns }: { rows: number; columns: number }) => {
  const cols = Array.from({ length: columns }, (_, i) => i);
  return (
    <Table aria-hidden="true">
      <TableHeader>
        <TableRow>
          {cols.map((c) => (
            <TableHead key={c}>
              <Skeleton className="h-lh w-1/2 text-sm" />
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {Array.from({ length: rows }, (_, r) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: placeholder rows never reorder.
          <TableRow key={r}>
            {cols.map((c) => (
              <TableCell key={c}>
                <Skeleton className="h-lh w-2/3 text-sm" />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};
