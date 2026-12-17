/**
 * @file chart-table.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The chart's numbers as a table in a scroll box with a sticky header: the fallback for every reader.
 * @whererun [SERVER]
 */

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CHART_HEIGHT } from "@/constants/charts";
import type { ChartTable as ChartTableData } from "@/lib/charts/table";

/** Every row, scrolling past the chart's height; the header stays in view. */
export const ChartTable = ({ title, table }: { title: string; table: ChartTableData }) => (
  <div className="overflow-auto" style={{ maxHeight: CHART_HEIGHT }}>
    <Table>
      <TableCaption>{title} data</TableCaption>
      <TableHeader className="surface-1 sticky top-0">
        <TableRow>
          {table.head.map((h) => (
            <TableHead key={h} scope="col">
              {h}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {table.rows.map((row) => (
          <TableRow key={row.join("|")}>
            {row.map((cell, i) => (
              <TableCell key={table.head[i]} data-label={table.head[i]} className="tabular-nums">
                {cell}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </div>
);
