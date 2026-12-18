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
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
};

/** True for IPv6 addresses no webhook may reach, IPv4-mapped ones included. */
const privateV6 = (ip: string): boolean => {
  const v6 = ip.toLowerCase();
  if (v6 === "::" || v6 === "::1") return true;
  if (/^f[cd]/.test(v6) || /^fe[89ab]/.test(v6) || v6.startsWith("ff")) return true;
  const mapped = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(v6);
  if (mapped) {
    const hi = Number.parseInt(mapped[1] as string, 16);
    const lo = Number.parseInt(mapped[2] as string, 16);
    return privateV4(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
  }
  const dotted = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(v6);
  return dotted ? privateV4(dotted[1] as string) : false;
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
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (!production && url.protocol === "http:" && (host === "localhost" || host === "127.0.0.1"))
    return null;
  if (url.protocol !== "https:") return "webhooks.errors.https";
  if (url.username || url.password) return "webhooks.errors.url";
  if (BLOCKED_NAMES.test(host) || privateV4(host) || (host.includes(":") && privateV6(host)))
    return "webhooks.errors.private";
  return null;
};
