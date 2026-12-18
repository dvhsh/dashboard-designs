/**
 * @file actions.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Records page actions: import checked CSV rows into the sample.
 * @whererun [SERVER]
 */

"use server";

import { type ImportResult, importRecords } from "@/lib/sample/records-import";

/** Imports rows the browser previewed; the server checks every one again. */
export const importRecordsAction = async (rows: unknown): Promise<ImportResult> =>
  importRecords(rows);
