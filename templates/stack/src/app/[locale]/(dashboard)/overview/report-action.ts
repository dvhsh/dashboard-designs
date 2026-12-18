/**
 * @file report-action.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The sample report form's server action: checks the report and answers; nothing is stored.
 * @whererun [SERVER]
 */

"use server";

import { checkReport, type ReportState } from "@/lib/sample/report";

/**
 * Checks a submitted report against today's date in UTC.
 * @param _prev The previous state (unused).
 * @param form The submitted form.
 */
export const reportAction = async (_prev: ReportState, form: FormData): Promise<ReportState> =>
  checkReport(form, new Date().toISOString().slice(0, 10));
