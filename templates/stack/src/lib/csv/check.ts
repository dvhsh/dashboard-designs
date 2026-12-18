/**
 * @file check.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Checks parsed CSV rows against a zod object: headers matched by name whatever their case and spacing, missing or doubled columns named, and every bad row reported with its file line and field.
 * @whererun [SHARED]
 */

import type { z } from "zod";
import type { ParsedCsv } from "@/lib/csv/parse";
import { isFormulaLike } from "@/lib/csv/write";

/** One rejected row. `message` is the schema's message for its first problem. */
export type BadRow = { line: number; field: string; message: string };

/** The outcome: rows to import, rows to show as wrong, and column problems. */
export type CheckedRows<T> = { good: T[]; bad: BadRow[]; missing: string[]; duplicate: string[] };

const norm = (name: string): string => name.toLowerCase().replace(/[\s_-]+/g, "");

/** A message that is already a message key, as a schema's own refinements give. */
const KEY = /^[a-z]+(?:\.[A-Za-z]+)+$/;

/**
 * A cell as the schema should see it: trimmed, empty as "not given", and without the `'` the
 * writer put before formula-like text, so an export imports back unchanged.
 */
const cellValue = (raw: string | undefined): string | undefined => {
  const text = raw?.trim() ?? "";
  if (text === "") return undefined;
  return text.startsWith("'") && isFormulaLike(text.slice(1)) ? text.slice(1) : text;
};

/**
 * Validates each row with `schema`.
 * @param parsed From parseCsv.
 * @param schema One object schema; its keys are the fields.
 */
export const checkRows = <S extends z.ZodObject>(
  parsed: ParsedCsv,
  schema: S,
): CheckedRows<z.output<S>> => {
  const fields = Object.keys(schema.shape);
  const byNorm = new Map(fields.map((f) => [norm(f), f]));
  const columns = parsed.header.map((h) => byNorm.get(norm(h)));
  const counts = new Map<string, number>();
  for (const f of columns) if (f) counts.set(f, (counts.get(f) ?? 0) + 1);
  const duplicate = [...counts].filter(([, n]) => n > 1).map(([f]) => f);
  const missing = fields.filter(
    (f) => !counts.has(f) && !(schema.shape[f] as z.ZodType).safeParse(undefined).success,
  );
  if (duplicate.length > 0 || missing.length > 0) return { good: [], bad: [], missing, duplicate };

  const good: z.output<S>[] = [];
  const bad: BadRow[] = [];
  for (const row of parsed.rows) {
    const record: Record<string, string | undefined> = {};
    columns.forEach((field, i) => {
      // An empty cell is "not given", so optional fields take their default.
      if (field) record[field] = cellValue(row.cells[i]);
    });
    const result = schema.safeParse(record);
    if (result.success) good.push(result.data);
    else {
      const issue = result.error.issues[0];
      const field = String(issue?.path[0] ?? "");
      // Messages are keys: the schema's own, else required or invalid.
      const message =
        issue && KEY.test(issue.message)
          ? issue.message
          : record[field] === undefined
            ? "errors.csvRequired"
            : "errors.csvInvalid";
      bad.push({ line: row.line, field, message });
    }
  }
  return { good, bad, missing, duplicate };
};
