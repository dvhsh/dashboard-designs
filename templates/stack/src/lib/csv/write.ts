/**
 * @file write.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Writes CSV (RFC 4180, CRLF) that spreadsheets open as plain data: a UTF-8 BOM so Excel reads the encoding, and a leading apostrophe on any cell a spreadsheet would run as a formula.
 * @whererun [SHARED]
 */

/** One column: the row field it reads and the header it writes. */
export type CsvColumn = { readonly key: string; readonly header: string };

type Cell = string | number | boolean | null | undefined;

// Formula starts, including full-width forms some spreadsheets fold to ASCII.
const TRIGGER = /^[=+\-@\t\r\n\uFF1D\uFF0B\uFF0D\uFF20]/;
const PLAIN_NUMBER = /^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i;
const NEEDS_QUOTES = /[",\r\n]/;

/**
 * True when a spreadsheet could run `value` as a formula: a formula start, also after leading
 * spaces (some importers trim first). Plain numbers, negative ones included, are not formulas.
 * @param value The cell text.
 */
export const isFormulaLike = (value: string): boolean =>
  (TRIGGER.test(value) || TRIGGER.test(value.trimStart())) && !PLAIN_NUMBER.test(value);

/**
 * A cell a spreadsheet would read as a formula, kept as text with a leading `'`. Plain negative
 * numbers stay numbers.
 * @param value The cell text.
 */
export const guardCell = (value: string): string => (isFormulaLike(value) ? `'${value}` : value);

const cell = (value: Cell): string => {
  if (value === null || value === undefined) return "";
  // An empty string is written as "" so a row of one empty cell is not read as a blank line.
  if (value === "") return '""';
  const text = guardCell(String(value));
  return NEEDS_QUOTES.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

const line = (cells: Cell[]): string => `${cells.map(cell).join(",")}\r\n`;

/**
 * The whole CSV for `rows`, header first.
 * @param columns The columns, in order.
 * @param rows Records keyed by column `key`.
 */
export const toCsv = (columns: readonly CsvColumn[], rows: Record<string, Cell>[]): string =>
  line(columns.map((c) => c.header)) + rows.map((r) => line(columns.map((c) => r[c.key]))).join("");

/**
 * A CSV file as a byte stream: BOM, header, then each row as it arrives.
 * @param columns The columns, in order.
 * @param rows The rows, read lazily.
 */
export const csvStream = (
  columns: readonly CsvColumn[],
  rows: AsyncIterable<Record<string, Cell>>,
): ReadableStream<Uint8Array> => {
  const encoder = new TextEncoder();
  const iterator = rows[Symbol.asyncIterator]();
  return new ReadableStream<Uint8Array>({
    start: (controller) =>
      controller.enqueue(encoder.encode(`﻿${line(columns.map((c) => c.header))}`)),
    pull: async (controller) => {
      const next = await iterator.next();
      if (next.done) controller.close();
      else controller.enqueue(encoder.encode(line(columns.map((c) => next.value[c.key]))));
    },
    cancel: async () => {
      await iterator.return?.();
    },
  });
};
