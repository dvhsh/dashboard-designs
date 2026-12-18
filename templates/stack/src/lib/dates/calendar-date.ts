/**
 * @file calendar-date.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Plain calendar dates as `YYYY-MM-DD`: strict parsing, formatting and the next day, with no time zone involved.
 * @whererun [SHARED]
 */

import { type CalendarDate, parseDate } from "@internationalized/date";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The date `s` names, or null for anything that is not a real `YYYY-MM-DD` day.
 * @param s A submitted or URL value.
 */
export const parseIsoDate = (s: string | null | undefined): CalendarDate | null => {
  if (!s || !ISO.test(s)) return null;
  try {
    const d = parseDate(s);
    return d.toString() === s ? d : null;
  } catch {
    return null;
  }
};

/**
 * `YYYY-MM-DD` for a calendar date.
 * @param d The date.
 */
export const toIsoDate = (d: CalendarDate): string => d.toString();

/**
 * The day after an ISO date, for an inclusive end: `createdAt < dayAfterIso(to)`.
 * @param s A valid `YYYY-MM-DD`.
 */
export const dayAfterIso = (s: string): string => parseDate(s).add({ days: 1 }).toString();
