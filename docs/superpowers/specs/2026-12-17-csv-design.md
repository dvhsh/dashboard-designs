# CSV export and import: design

Date: 2026-12-17 · Branch: `feat/dashboard-csv` · Tier: stack · Goal: `docs/superpowers/goal.md` phase 3

## Intent

People take dashboard data to a spreadsheet, and bring lists back in. Export must give exactly the rows they are looking at: the current search, filters and sort, every page and not just this one. Import must show what will happen before anything is written: which rows are good, which are wrong and why. And a spreadsheet must never be able to run a formula a cell smuggled in.

## Goals

- `GET /api/records/export` streams the current list query as CSV. It is linked as **Export CSV** from the records toolbar, carrying the URL's query.
- Import on `/records`. Pick a `.csv` file (FileInput, 1 MB) and the browser parses it. A preview then shows:
  - the first 20 rows
  - the count of good rows
  - every bad row, with its row number, field and reason

  **Import N rows** sends only the good rows to a server action. The action validates them again and adds them.
- A generic `src/lib/csv/` (`toCsv`, `parseCsv`, `checkRows`) that any list can reuse, documented in a `dashboard-csv` section of the data-views skill. A new skill is not needed.

## Non-goals

- Excel `.xlsx`. Column mapping UI: headers must name the fields, case and spacing ignored. Background imports for huge files (phase 8 can take them later).

## Anti-goals

- **CSV injection.** A cell starting with `=`, `+`, `-`, `@`, a tab or a CR is exported with a leading `'`. Import keeps such text as text, and nothing evaluates it.
- **A partial import that leaves no record of which rows failed.** Import is all-good-rows-or-nothing in one call, and the preview listed the bad ones before.
- **Mojibake in Excel.** Exports start with a UTF-8 BOM. Import strips one.

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | An in-house RFC 4180 writer and parser, with the parse in the browser and a re-check on the server | No dependency. The preview is instant and needs no upload. The server never trusts the browser's parse, because it re-validates typed rows. |
| B | papaparse | Battle-tested, but a dependency for about 80 lines, against the minimal-deps rule. |
| C | Upload the file, then parse on the server | The preview needs a round trip, and the 1 MB server-action body limit applies to the file itself. |

## Design

- `toCsv(columns: { key, header }[], rows)`:
  - It quotes any cell containing `"`, `,`, CR or LF, and doubles the quotes inside.
  - It guards formula cells.
  - It writes CRLF line ends.
  - `csvStream(columns, rowsAsyncIterable)` adds the BOM and yields chunks.
- `parseCsv(text, { maxRows = 5000 })` returns `{ header: string[]; rows: string[][] }` or throws `CsvError` with a line number. It handles:
  - a stripped BOM
  - quoted fields with commas, quotes and newlines
  - CRLF or LF line ends
  - a trailing newline
  - an unclosed quote, which is an error at its line
  - too many rows, which is an error
- `checkRows(parsed, schema: z.ZodObject, { aliases })`:
  - It maps headers to fields by normalised name (lowercase, spaces and underscores dropped).
  - It parses each row with the schema.
  - It returns `{ good: T[]; bad: { line: number; field: string; message: string }[]; missing: string[] }`, where `missing` lists required fields with no column.
- **Records export.** It reads every matching row in pages of 500 through `listRecordsByCursor` until done, capped at 10,000 rows. It sends `Content-Disposition: attachment; filename="records-YYYY-MM-DD.csv"`, `text/csv; charset=utf-8`, and `no-store`. Its columns are `title`, `kind`, `amount` and `createdAt`.
- **Records import schema:**
  - `title`: 1 to 120 characters
  - `kind`: one of the five kinds
  - `amount`: a number with at most 2 decimals
  - `createdAt`: an optional ISO date or date-time, defaulting to now

  `importRecordsAction(rows)` re-parses with the same schema, caps at 2,000 rows, and calls `addRecords` in the sample store.
- **UI:**
  - `RecordsImport` is a client component in `components/records/`, shown in a `Dialog` opened from the toolbar.
  - It shows FileInput, then a preview `DataTable` and an error list, then **Import N rows**.
  - The result is announced, the dialog closes, and the list refreshes.
- **Messages:** `records.export` and `records.import.*`, and `errors.csv*` for parse errors, which carry the line number.

## Tests

- `tests/lib/csv/write.test.ts`: quoting, formula guard, CRLF, BOM.
- `tests/lib/csv/parse.test.ts`: a round trip of tricky cells, a stripped BOM, LF and CRLF, an unclosed quote with its line, and the row cap.
- `tests/lib/csv/check.test.ts`: header aliases, missing columns, bad rows with line numbers (header = line 1).
- `tests/lib/sample/records-data.test.ts`: `addRecords`.
- `tests/app/api/records/export.test.ts`, mirroring the existing route tests: the query is honoured and all pages are included.
- The records import action re-validates and refuses rows over the cap.
- The records import component: a file with two good rows and one bad one shows "Import 2 rows" and the bad row's line.
- No markup tests.

## Left to the builder

- The exact preview layout.
- Whether export lives in `src/app/api/records/export/route.ts`. That is the default.

## Review

One Opus review of the whole branch, then one fix pass. Each fix has a test that failed first.

Fixed:

- Critical: amounts with cents (19.99, 0.29) were refused, because the two-decimal check compared floats. Amounts are now checked as text with `^-?\d+(\.\d{1,2})?$`, which also refuses `" "`, `0x10` and `1e3` (`record-schema.test.ts`).
- A guarded cell came back with its `'`, so each export and import added another one. `checkRows` now drops the writer's `'` before formula-like text (`check.test.ts` round trip).
- The formula guard missed leading spaces, a no-break space, full-width `＝＋－＠` and a leading newline, and it guarded `-1e3`. It now checks the trimmed text with the extended set, and exponent numbers pass (`write.test.ts`).
- The browser accepted 5,000 rows but the server takes 2,000. The browser now stops at `MAX_IMPORT_ROWS` and says so (`records-import.test.tsx`).
- Row problems showed zod's English. They are now message keys: the schema's own (`errors.csvAmount`, `errors.csvDate`), else `errors.csvRequired` or `errors.csvInvalid` (`check.test.ts`).
- The import result's error is now `"invalid" | "tooMany"`, typed, with no string surgery.
- `createdAt` took anything `Date.parse` accepts ("1", locale dates). Only an ISO date (midnight UTC) or an ISO date-time with a zone is accepted now (`record-schema.test.ts`).
- Minor, fixed: cells are trimmed, so a blank amount is missing rather than 0 (`check.test.ts`). Line counts stay right in CR-only files with multi-line cells (`parse.test.ts`).

Rulings on the rest:

- After a refused import, the Import button stays next to the error so the person can try again. Re-picking the same file depends on `FileInput`, which lists a file once.
- The parser is lenient with malformed quoting (`"a"b` reads as `ab`). Strictness would refuse files that spreadsheets export.
- Unknown columns are ignored without a warning. A misspelled required column already shows as missing.
- A header-only file shows "0 rows are ready" with no button. An empty file lists the missing columns.
- The 20,000-row sample cap drops the oldest rows silently. It is a sample, held in memory.
- The import action is public and relies on Next's 1 MB action limit, like the other sample routes. The skill tells adopters to add auth, a rate limit and an explicit body limit.

No deferred minors.

