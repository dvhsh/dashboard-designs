/**
 * @file parse.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description CSV in: RFC 4180 quoting, either line end, a BOM dropped, errors that name the file's line, and a row cap.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { CsvError, parseCsv } from "@/lib/csv/parse";
import { toCsv } from "@/lib/csv/write";

describe("parseCsv", () => {
  test("round-trips what toCsv writes, guarded cells as text", () => {
    const cols = [{ key: "a", header: "A" }];
    const cells = ['say "hi", ok', "two\r\nlines", "=1+1", ""];
    const { header, rows } = parseCsv(
      toCsv(
        cols,
        cells.map((a) => ({ a })),
      ),
    );
    expect(header).toEqual(["A"]);
    expect(rows.map((r) => r.cells[0])).toEqual(['say "hi", ok', "two\r\nlines", "'=1+1", ""]);
  });

  test("drops a BOM, takes LF, ignores a trailing newline and blank lines", () => {
    const { header, rows } = parseCsv("﻿a,b\n1,2\n\n3,4\n");
    expect(header).toEqual(["a", "b"]);
    expect(rows.map((r) => r.cells)).toEqual([
      ["1", "2"],
      ["3", "4"],
    ]);
  });

  test("each row knows the file line it starts on, even after a multi-line cell", () => {
    const { rows } = parseCsv('a\n"x\ny"\nz\n');
    expect(rows.map((r) => r.line)).toEqual([2, 4]);
  });

  test("an unclosed quote names its line", () => {
    expect(() => parseCsv('a\nok\n"broken\n')).toThrow(CsvError);
    try {
      parseCsv('a\nok\n"broken\n');
    } catch (error) {
      expect((error as CsvError).line).toBe(3);
    }
  });

  test("too many rows is refused", () => {
    expect(() => parseCsv(`a\n${"1\n".repeat(6)}`, { maxRows: 5 })).toThrow(CsvError);
  });

  test("CR-only files count lines inside quoted cells too", () => {
    const { rows } = parseCsv('a\r"x\ry"\rz\r');
    expect(rows.map((r) => r.line)).toEqual([2, 4]);
  });
});
