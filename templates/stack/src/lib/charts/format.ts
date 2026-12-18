/**
 * @file format.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Chart value and x-axis formats. Keys, not functions, so they cross the server boundary.
 * @whererun [SHARED]
 */

/** How a chart value reads. `percent` takes a 0 to 1 ratio, `duration` milliseconds. */
export type ChartFormat = "number" | "compact" | "percent" | "currency" | "duration";

/** How an x value reads. Dates are shown in UTC so server and browser agree. */
export type XFormat = "category" | "day" | "hour" | "month";

const VALUE: Record<ChartFormat, Intl.NumberFormatOptions> = {
  number: { maximumFractionDigits: 0 },
  compact: { notation: "compact", maximumFractionDigits: 1 },
  percent: { style: "percent", maximumFractionDigits: 1 },
  currency: { style: "currency", currency: "USD" },
  duration: { style: "unit", unit: "millisecond", unitDisplay: "short", maximumFractionDigits: 0 },
};

const DATE: Record<Exclude<XFormat, "category">, Intl.DateTimeFormatOptions> = {
  day: { timeZone: "UTC", month: "short", day: "numeric" },
  hour: {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  },
  month: { timeZone: "UTC", month: "short", year: "numeric" },
};

/** Formatters by locale and format, built once each: a chart formats every tick. */
const numbers = new Map<string, Intl.NumberFormat>();
const dates = new Map<string, Intl.DateTimeFormat>();

/**
 * Formats a chart value; anything not a finite number reads as a dash.
 * @param value The value.
 * @param format Which format.
 * @param locale The page's locale.
 */
export const formatValue = (
  value: number | null | undefined,
  format: ChartFormat,
  locale = "en",
): string => {
  if (typeof value !== "number" || !Number.isFinite(value)) return "–";
  const id = `${locale}:${format}`;
  const f = numbers.get(id) ?? new Intl.NumberFormat(locale, VALUE[format]);
  numbers.set(id, f);
  return f.format(value);
};

/** `2026-12-01 14:00:00` or `2026-12-01T14:00`: a date and time with no zone, read as UTC. */
const NO_ZONE = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/;

/**
 * Formats an x value. A date and time without a zone is UTC. A date that does not parse is shown as given.
 * @param value The x value.
 * @param format Which format.
 * @param locale The page's locale.
 */
export const formatX = (value: string | number, format: XFormat, locale = "en"): string => {
  if (format === "category") return String(value);
  const date = new Date(
    typeof value === "string" && NO_ZONE.test(value) ? `${value.replace(" ", "T")}Z` : value,
  );
  if (Number.isNaN(date.getTime())) return String(value);
  const id = `${locale}:${format}`;
  const f = dates.get(id) ?? new Intl.DateTimeFormat(locale, DATE[format]);
  dates.set(id, f);
  return f.format(date);
};
