/**
 * @file record-schema.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description What an imported sample record must be. Shared: the browser previews with it and the server checks again with it.
 * @whererun [SHARED]
 */

import { z } from "zod";

/** The sample's record kinds. */
export const RECORD_KINDS = ["Invoice", "Deploy", "Report", "Ticket", "Alert"] as const;

/** One imported row. `createdAt` takes a date or a date-time and defaults to now. */
export const RECORD_IMPORT_SCHEMA = z.object({
  title: z.string().trim().min(1).max(120),
  kind: z.enum(RECORD_KINDS),
  amount: z.coerce
    .number()
    .finite()
    .refine((n) => Math.round(n * 100) === n * 100, { message: "At most 2 decimals" }),
  createdAt: z
    .string()
    .optional()
    .refine((s) => s === undefined || !Number.isNaN(Date.parse(s)), { message: "Not a date" })
    .transform((s) => (s === undefined ? new Date() : new Date(s)).toISOString()),
});

/** A checked row, ready to add. */
export type ImportedRecord = z.output<typeof RECORD_IMPORT_SCHEMA>;
