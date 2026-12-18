/**
 * @file check.test.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Rows against a schema: headers matched loosely, missing and duplicate columns named, each bad row with its line and field.
 * @whererun [SERVER]
 */

import { describe, expect, test } from "vitest";
import { z } from "zod";
import { checkRows } from "@/lib/csv/check";
import { parseCsv } from "@/lib/csv/parse";
import { toCsv } from "@/lib/csv/write";

const schema = z.object({
  title: z.string().min(1),
  amount: z.coerce.number(),
  createdAt: z.string().optional(),
});

describe("checkRows", () => {
  test("headers match whatever their case and spacing", () => {
    const out = checkRows(parseCsv("TITLE,Amount,Created At\nx,1,2026-01-01\n"), schema);
    expect(out.good).toEqual([{ title: "x", amount: 1, createdAt: "2026-01-01" }]);
  });

  test("bad rows carry their line and field; good rows still come through", () => {
    const out = checkRows(parseCsv("title,amount\nok,1\n,2\nfine,abc\n"), schema);
    expect(out.good).toHaveLength(1);
    expect(out.bad.map((b) => [b.line, b.field])).toEqual([
      [3, "title"],
      [4, "amount"],
    ]);
  });

  test("a required column that is missing is named, and a duplicate header refused", () => {
    expect(checkRows(parseCsv("amount\n1\n"), schema).missing).toEqual(["title"]);
    expect(checkRows(parseCsv("title,Title\na,b\n"), schema).duplicate).toEqual(["title"]);
  });

  test("a guarded cell comes back as its own text, so export and import round-trip", () => {
    const csv = toCsv(
      [
        { key: "title", header: "title" },
        { key: "amount", header: "amount" },
      ],
      [
        { title: "-2+3", amount: 1 },
        { title: "@SUM(A1)", amount: 2 },
      ],
    );
    expect(checkRows(parseCsv(csv), schema).good.map((r) => r.title)).toEqual(["-2+3", "@SUM(A1)"]);
  });

  test("problems are message keys, not the schema's English", () => {
    const out = checkRows(parseCsv("title,amount\n,1\nok,abc\n"), schema);
    expect(out.bad.map((b) => b.message)).toEqual(["errors.csvRequired", "errors.csvInvalid"]);
  });

  test("cells are trimmed: a blank amount is missing, not zero", () => {
    const out = checkRows(parseCsv("title,amount\n x , \n"), schema);
    expect(out.bad.map((b) => b.field)).toEqual(["amount"]);
  });
});
