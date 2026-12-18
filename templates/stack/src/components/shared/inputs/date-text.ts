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
