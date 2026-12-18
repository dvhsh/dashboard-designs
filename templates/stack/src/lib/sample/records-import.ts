/**
 * @file records-import.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Adds imported rows to the sample records after checking every one again on the server: all valid or nothing written, and never more than the cap.
 * @whererun [SERVER]
 */

import { z } from "zod";
import { RECORD_IMPORT_SCHEMA } from "@/lib/sample/record-schema";
import { addRecords } from "@/lib/sample/records-data";

/** The most rows one import adds. */
export const MAX_IMPORT_ROWS = 2000;

/** The import's answer: how many were added, or a message key. */
export type ImportResult = { ok: true; added: number } | { ok: false; error: string };

const BATCH = z.array(RECORD_IMPORT_SCHEMA).max(MAX_IMPORT_ROWS);

/**
 * Checks and adds rows. The browser already checked them; this does not trust that.
 * @param raw What the action received.
 */
export const importRecords = (raw: unknown): ImportResult => {
  const parsed = BATCH.safeParse(raw);
  if (!parsed.success)
    return {
      ok: false,
      error:
        Array.isArray(raw) && raw.length > MAX_IMPORT_ROWS
          ? "records.import.tooMany"
          : "records.import.invalid",
    };
  return { ok: true, added: addRecords(parsed.data).length };
};
