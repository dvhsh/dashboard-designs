/**
 * @file request-id.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Request ids for log correlation: a fresh UUID, or a safe inbound x-request-id or cf-ray when the proxy in front is trusted.
 * @whererun [SERVER]
 */

/** The header a request id is read from and echoed in. */
export const REQUEST_ID_HEADER = "x-request-id";

/** 1-128 characters of `[A-Za-z0-9._:-]`: nothing that can forge a log line. */
const SAFE_ID = /^[A-Za-z0-9._:-]{1,128}$/;

/** Headers an id may arrive under, in order of preference. */
const SOURCES = [REQUEST_ID_HEADER, "cf-ray"] as const;

/** Headers as a Request carries them or as `onRequestError` receives them. */
export type RequestHeaders = Headers | Record<string, string | string[] | undefined>;

const header = (headers: RequestHeaders, name: string): string | undefined => {
  const raw = headers instanceof Headers ? headers.get(name) : headers[name];
  return (Array.isArray(raw) ? raw[0] : raw)?.trim() || undefined;
};

/**
 * The inbound request id, or undefined when absent or unsafe.
 * @param headers Request headers.
 */
export const requestIdFrom = (headers: RequestHeaders): string | undefined => {
  for (const name of SOURCES) {
    const value = header(headers, name);
    if (value && SAFE_ID.test(value)) return value;
  }
  return undefined;
};

/**
 * The id for this request: the inbound one when trusted and safe, else a new UUID.
 * Untrusted by default: any caller could otherwise reuse another request's id.
 * @param headers Request headers.
 * @param trust Reuse an inbound id (`TRUST_REQUEST_ID`, behind Cloudflare or a proxy that sets it).
 */
export const newRequestId = (headers: RequestHeaders, trust = false): string =>
  (trust ? requestIdFrom(headers) : undefined) ?? crypto.randomUUID();
