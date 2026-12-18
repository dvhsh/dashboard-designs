/**
 * @file date-text.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Shared by the date pickers: an ISO date in the locale's medium style, and the range message for a value outside min and max.
 * @whererun [SHARED]
 */

import type { CalendarDate } from "@internationalized/date";
import { DateFormatter, parseDate } from "@internationalized/date";

/**
 * An ISO date as the locale writes it, without any time-zone shift.
 * @param iso A valid `YYYY-MM-DD`.
 * @param locale The React Aria locale.
 */
export const formatIso = (iso: string, locale: string): string =>
  new DateFormatter(locale, { dateStyle: "medium", timeZone: "UTC" }).format(
    parseDate(iso).toDate("UTC"),
  );

/**
 * The message (a key carrying its values as a query, as `useText` reads it) when `d` is outside
 * the bounds, else undefined.
 * @param d The chosen date.
 * @param bounds `min` and `max` as ISO strings.
 * @param locale For the dates inside the message.
 */
export const rangeProblem = (
  d: CalendarDate | null,
  bounds: { min?: string; max?: string },
  locale: string,
): string | undefined => {
  if (!d) return undefined;
  if (bounds.min && d.compare(parseDate(bounds.min)) < 0)
    return `inputs.dateTooEarly?${new URLSearchParams({ min: formatIso(bounds.min, locale) })}`;
  if (bounds.max && d.compare(parseDate(bounds.max)) > 0)
    return `inputs.dateTooLate?${new URLSearchParams({ max: formatIso(bounds.max, locale) })}`;
  return undefined;
};

/** A range as ISO strings. */
export type IsoRange = { from: string; to: string };

/**
 * What a range picker does with a change: a reversed range stays on screen as a draft and is
 * never handed on (a filter would drop it and wipe what was typed); anything else is handed on.
 * @param r The new range, or null when cleared.
 * @returns `draft` to show instead of the value, and `emit` for onChange (undefined: do not call).
 */
export const rangeUpdate = (
  r: { start: CalendarDate; end: CalendarDate } | null,
): {
  draft: { start: CalendarDate; end: CalendarDate } | null;
  emit: IsoRange | null | undefined;
} => {
  if (!r) return { draft: null, emit: null };
  if (r.end.compare(r.start) < 0) return { draft: r, emit: undefined };
  return { draft: null, emit: { from: r.start.toString(), to: r.end.toString() } };
};
