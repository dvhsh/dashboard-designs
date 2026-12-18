/**
 * @file record-schema.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description What an imported sample record must be. Shared: the browser previews with it and the server checks again with it, so its messages are keys.
 * @whererun [SHARED]
 */

import { z } from "zod";
import { parseIsoDate } from "@/lib/dates/calendar-date";

/** The sample's record kinds. */
export const RECORD_KINDS = ["Invoice", "Deploy", "Report", "Ticket", "Alert"] as const;

/** The most rows one import adds; the browser stops at the same number. */
export const MAX_IMPORT_ROWS = 2000;

const AMOUNT = /^-?\d+(?:\.\d{1,2})?$/;
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;

/** An ISO date (midnight UTC) or an ISO date-time with its zone, as an ISO instant; else null. */
const instant = (s: string): string | null => {
  if (parseIsoDate(s)) return `${s}T00:00:00.000Z`;
  return DATE_TIME.test(s) && !Number.isNaN(Date.parse(s)) ? new Date(s).toISOString() : null;
};

/** One imported row. Amounts are checked as text, so 19.99 is exact and " " or 0x10 are refused. */
export const RECORD_IMPORT_SCHEMA = z.object({
  title: z.string().trim().min(1).max(120),
  kind: z.enum(RECORD_KINDS),
  amount: z.preprocess(
    (v) => (typeof v === "number" ? String(v) : v),
    z.string().trim().regex(AMOUNT, "errors.csvAmount").transform(Number),
  ),
  createdAt: z
    .string()
    .optional()
    .refine((s) => s === undefined || instant(s) !== null, "errors.csvDate")
    .transform((s) => (s === undefined ? new Date().toISOString() : (instant(s) as string))),
});

/** A checked row, ready to add. */
export type ImportedRecord = z.output<typeof RECORD_IMPORT_SCHEMA>;
