/**
 * @file device.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Readable names for the devices list: the browser and system from a user agent (a small in-house parser covering the common ones), and the session IP with empty and all-zero addresses dropped.
 * @whererun [SHARED]
 */

/** What a user agent names; either part is missing when it is not recognised. */
export type Device = { browser?: string; os?: string };

/** Browser tokens, most specific first: Edge and Opera also say Chrome, Chrome also says Safari. */
const BROWSERS: [RegExp, string][] = [
  [/\bEdg(?:e|A|iOS)?\//, "Edge"],
  [/\b(?:OPR|Opera)\//, "Opera"],
  [/\bSamsungBrowser\//, "Samsung Internet"],
  [/\b(?:Firefox|FxiOS)\//, "Firefox"],
  [/\b(?:HeadlessChrome|Chrome|CriOS|Chromium)\//, "Chrome"],
  [/\bVersion\/[\d.]+.*\bSafari\//, "Safari"],
];

/** System tokens, most specific first: iPhone and Android agents also say "Mac OS X" or "Linux". */
const SYSTEMS: [RegExp, string][] = [
  [/\biPad\b/, "iPadOS"],
  [/\b(?:iPhone|iPod)\b/, "iOS"],
  [/\bAndroid\b/, "Android"],
  [/\bCrOS\b/, "ChromeOS"],
  [/\bWindows\b/, "Windows"],
  [/\bMac OS X\b|\bMacintosh\b/, "macOS"],
  [/\bLinux\b/, "Linux"],
];

const first = (ua: string, table: [RegExp, string][]) => table.find(([re]) => re.test(ua))?.[1];

/**
 * The browser and system a user agent names.
 * @param ua The User-Agent header, if one was sent.
 */
export const describeDevice = (ua: string | null | undefined): Device => {
  if (!ua) return {};
  const browser = first(ua, BROWSERS);
  const os = first(ua, SYSTEMS);
  return { ...(browser ? { browser } : {}), ...(os ? { os } : {}) };
};

/**
 * The address to show, or null when it says nothing: missing, empty or all zeros (`::`,
 * `0.0.0.0`, the expanded IPv6 zero). IPv4 mapped into IPv6 (`::ffff:1.2.3.4`) shows as IPv4.
 * @param ip The session's IP.
 */
export const displayIp = (ip: string | null | undefined): string | null => {
  const value = ip?.trim().replace(/^::ffff:(?=\d+\.\d+\.\d+\.\d+$)/i, "");
  if (!value) return null;
  return /^[0:.]+$/.test(value) ? null : value;
};
