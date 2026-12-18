/**
 * @file url.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Whether a webhook URL may be called: public https only. The URL parser already turns decimal and hex hosts into dotted IPv4, so every private, loopback, link-local and metadata address is caught however it was written. DNS rebinding is not covered here (Workers cannot resolve first): put an egress proxy in front where that matters.
 * @whererun [SHARED]
 */

const BLOCKED_NAMES = /(^|\.)(localhost|local|internal|localdomain|home\.arpa)$/i;

/** True for IPv4 addresses no webhook may reach. */
const privateV4 = (ip: string): boolean => {
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  const [a = 0, b = 0] = p;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && b === 51) ||
    (a === 203 && b === 0) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
};

/** An IPv6 address as 8 numbers, or null when it is not one. */
const hextets = (ip: string): number[] | null => {
  const [head = "", tail] = ip.toLowerCase().split("::");
  const part = (x: string) => (x ? x.split(":") : []);
  const h = part(head);
  const t = tail === undefined ? [] : part(tail);
  const words = [
    ...h,
    ...(tail === undefined ? [] : Array(8 - h.length - t.length).fill("0")),
    ...t,
  ];
  if (words.length !== 8 || words.some((w) => !/^[0-9a-f]{1,4}$/.test(w))) return null;
  return words.map((w) => Number.parseInt(w, 16));
};

const v4Of = (hi: number, lo: number): string => `${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`;

/**
 * True for IPv6 addresses no webhook may reach, including every form that carries an IPv4
 * address inside it (mapped, translated, compatible, NAT64, 6to4).
 */
const privateV6 = (ip: string): boolean => {
  const w = hextets(ip);
  if (!w) return true;
  const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0] = w;
  const zero = (...xs: number[]) => xs.every((x) => x === 0);
  if (zero(a, b, c, d, e, f, g) && (h === 0 || h === 1)) return true;
  if (zero(a, b, c, d, e) && f === 0xffff) return privateV4(v4Of(g, h));
  if (zero(a, b, c, d) && e === 0xffff && f === 0) return privateV4(v4Of(g, h));
  if (zero(a, b, c, d, e, f)) return privateV4(v4Of(g, h));
  if (a === 0x64 && b === 0xff9b && zero(c, d, e, f)) return privateV4(v4Of(g, h));
  if (a === 0x2002) return privateV4(v4Of(b, c));
  if (a === 0x2001 && b === 0xdb8) return true;
  return (a & 0xfe00) === 0xfc00 || (a & 0xffc0) === 0xfe80 || (a & 0xff00) === 0xff00;
};

/**
 * Null when `raw` may receive webhooks, else a message key.
 * @param raw The URL as entered.
 * @param options.production In production only https is allowed; while developing, http://localhost too.
 */
export const checkWebhookUrl = (
  raw: string,
  { production }: { production: boolean },
): string | null => {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return "webhooks.errors.url";
  }
  // A trailing dot names the same host ("localhost." is localhost).
  const host = url.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (!production && url.protocol === "http:" && (host === "localhost" || host === "127.0.0.1"))
    return null;
  if (url.protocol !== "https:") return "webhooks.errors.https";
  if (url.username || url.password) return "webhooks.errors.url";
  if (BLOCKED_NAMES.test(host) || privateV4(host) || (host.includes(":") && privateV6(host)))
    return "webhooks.errors.private";
  return null;
};

/**
 * Null when every address a webhook host resolves to is public, else the "private" message key.
 * Catches names with private A records (127.0.0.1.nip.io). A rebind between this check and the
 * connection is still possible: an egress proxy closes that.
 * @param addresses What the host resolved to; empty means not resolved (Workers) and passes.
 */
export const checkResolved = (addresses: string[]): string | null =>
  addresses.some((a) => privateV4(a) || (a.includes(":") && privateV6(a)))
    ? "webhooks.errors.private"
    : null;
