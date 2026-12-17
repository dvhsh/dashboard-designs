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

const VALUE: Record<ChartFormat, Intl.NumberFormat> = {
  number: new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }),
  compact: new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }),
  percent: new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 }),
  currency: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }),
  duration: new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }),
};

const DATE: Record<Exclude<XFormat, "category">, Intl.DateTimeFormat> = {
  day: new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" }),
  hour: new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }),
  month: new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", year: "numeric" }),
};

/**
 * Formats a chart value; anything not a finite number reads as a dash.
 * @param value The value.
 * @param format Which format.
 */
export const formatValue = (value: number | null | undefined, format: ChartFormat): string => {
  if (typeof value !== "number" || !Number.isFinite(value)) return "–";
  const text = VALUE[format].format(value);
  return format === "duration" ? `${text} ms` : text;
};

/** `2026-12-01 14:00:00` or `2026-12-01T14:00`: a date and time with no zone, read as UTC. */
const NO_ZONE = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/;

/**
 * Formats an x value. A date and time without a zone is UTC. A date that does not parse is shown as given.
 * @param value The x value.
 * @param format Which format.
 */
export const formatX = (value: string | number, format: XFormat): string => {
  if (format === "category") return String(value);
  const date = new Date(
    typeof value === "string" && NO_ZONE.test(value) ? `${value.replace(" ", "T")}Z` : value,
  );
  return Number.isNaN(date.getTime()) ? String(value) : DATE[format].format(date);
};
