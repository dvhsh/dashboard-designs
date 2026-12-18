/**
 * @file sign.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Webhook secrets and signatures in the Standard Webhooks format, so receivers can use any of its libraries to verify.
 * @whererun [SERVER]
 */

const toBase64 = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes));
const fromBase64 = (text: string): Uint8Array =>
  Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

/** A new signing secret: `whsec_` and 32 random bytes in base64. */
export const newSecret = (): string =>
  `whsec_${toBase64(crypto.getRandomValues(new Uint8Array(32)))}`;

/**
 * The `webhook-signature` header value: `v1,` and base64 HMAC-SHA256 of `id.timestamp.body`.
 * @param secret The endpoint's secret.
 * @param id The message id (`webhook-id`).
 * @param timestamp Seconds since the epoch (`webhook-timestamp`).
 * @param body The exact request body.
 */
export const signature = async (
  secret: string,
  id: string,
  timestamp: number,
  body: string,
): Promise<string> => {
  const key = await crypto.subtle.importKey(
    "raw",
    fromBase64(secret.replace(/^whsec_/, "")) as BufferSource,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${id}.${timestamp}.${body}`),
  );
  return `v1,${toBase64(new Uint8Array(mac))}`;
};
