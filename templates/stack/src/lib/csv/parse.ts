/**
 * @file parse.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Reads CSV (RFC 4180): quoted cells with commas, quotes and line breaks, CRLF or LF, a BOM dropped, blank lines skipped. Each row keeps the file line it starts on, so errors point at the right place.
 * @whererun [SHARED]
 */

/** A parse failure at a file line (1-based). */
export class CsvError extends Error {
  readonly line: number;

  /**
   * @param message A message key.
   * @param line The file line.
   */
  constructor(message: string, line: number) {
    super(message);
    this.line = line;
  }
}

/** One data row and the file line it starts on. */
export type CsvRow = { line: number; cells: string[] };

/** A parsed file: the header cells and the data rows. */
export type ParsedCsv = { header: string[]; rows: CsvRow[] };

/**
 * Parses CSV text.
 * @param input The file's text.
 * @param options.maxRows The most data rows accepted.
 * @throws CsvError for an unclosed quote or too many rows.
 */
export const parseCsv = (
  input: string,
  { maxRows = 5000 }: { maxRows?: number } = {},
): ParsedCsv => {
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  const records: CsvRow[] = [];
  let cells: string[] = [];
  let value = "";
  let quoted = false;
  let line = 1;
  let start = 1;
  let touched = false;

  const endCell = () => {
    cells.push(value);
    value = "";
  };
  const endRow = () => {
    endCell();
    // A blank line is no row.
    if (touched || cells.length > 1 || cells[0] !== "") records.push({ line: start, cells });
    if (records.length > maxRows + 1) throw new CsvError("errors.csvTooManyRows", line);
    cells = [];
    touched = false;
  };

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        value += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else {
        // A line break inside quotes: LF, CRLF (counted at its LF) or a lone CR.
        if (ch === "\n" || (ch === "\r" && text[i + 1] !== "\n")) line++;
        value += ch;
      }
      continue;
    }
    if (ch === '"' && value === "") {
      quoted = true;
      touched = true;
    } else if (ch === ",") {
      endCell();
      touched = true;
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      endRow();
      line++;
      start = line;
    } else value += ch;
  }
  if (quoted) throw new CsvError("errors.csvUnclosedQuote", start);
  if (value !== "" || cells.length > 0 || touched) endRow();

  const [header, ...rows] = records;
  return { header: header?.cells ?? [], rows };
};
