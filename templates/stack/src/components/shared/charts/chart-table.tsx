/**
 * @file chart-table.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The chart's numbers as a table in a scroll box with a sticky header: the fallback for every reader.
 * @whererun [SERVER]
 */

import { useTranslations } from "next-intl";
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
export const ChartTable = ({ title, table }: { title: string; table: ChartTableData }) => {
  const t = useTranslations("charts");
  // Two rows can read the same (the same day across hours): number repeats so keys stay unique.
  const seen = new Map<string, number>();
  const keys = table.rows.map((row) => {
    const text = row.join("|");
    const n = (seen.get(text) ?? 0) + 1;
    seen.set(text, n);
    return `${text}#${n}`;
  });
  return (
    <div className="overflow-auto" style={{ maxHeight: CHART_HEIGHT }}>
      <Table>
        <TableCaption>{t("tableCaption", { title })}</TableCaption>
        <TableHeader className="surface-1 sticky top-0">
          <TableRow>
            {table.head.map((h) => (
              <TableHead key={h} scope="col">
                {h}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        {/* The cells are data (dates and numbers), not interface text. */}
        <TableBody translate="no">
          {table.rows.map((row, r) => (
            <TableRow key={keys[r]}>
              {row.map((cell, c) => (
                <TableCell key={table.head[c]} data-label={table.head[c]} className="tabular-nums">
                  {cell}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};
