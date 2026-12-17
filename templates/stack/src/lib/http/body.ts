/**
 * @file body.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Capped, validated JSON request bodies: 415 wrong type, 413 too big, 400 invalid.
 * @whererun [SERVER]
 */

import type { z } from "zod";
import { jsonError } from "@/lib/http/respond";

/** Default body cap in bytes. Raise per route, never globally. */
export const MAX_BODY_BYTES = 16_384;

/** A parsed body, or the error response to return as-is. */
export type ParsedBody<T> = { ok: true; data: T } | { ok: false; response: Response };

/**
 * Read a body as text, stopping as soon as it passes the cap (chunked bodies have no length).
 * @param request Incoming request.
 * @param maxBytes Byte cap.
 * @returns The text, or null when too large.
 */
const readCapped = async (request: Request, maxBytes: number): Promise<string | null> => {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    size += part.value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(part.value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
};

/**
 * Read and validate a JSON body without trusting Content-Length.
 * @param request Incoming request.
 * @param schema Body schema.
 * @param maxBytes Byte cap.
 * @returns Data, or a 415/413/400 response with per-field messages.
 */
export const parseJsonBody = async <T extends z.ZodType>(
  request: Request,
  schema: T,
  maxBytes = MAX_BODY_BYTES,
): Promise<ParsedBody<z.output<T>>> => {
  const type = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (!type.startsWith("application/json"))
    return { ok: false, response: jsonError("UNSUPPORTED_MEDIA") };
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes)
    return { ok: false, response: jsonError("TOO_LARGE") };
  const text = await readCapped(request, maxBytes);
  if (text === null) return { ok: false, response: jsonError("TOO_LARGE") };
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    // Malformed JSON is the client's error: answer 400, nothing to log.
    return { ok: false, response: jsonError("VALIDATION", "That request was not valid JSON.") };
  }
  const parsed = schema.safeParse(body);
  if (parsed.success) return { ok: true, data: parsed.data };
  return { ok: false, response: jsonError("VALIDATION", undefined, fieldErrors(parsed.error)) };
};

/**
 * First message per field, keyed by dotted path ("" for the root).
 * @param error A zod error.
 */
export const fieldErrors = (error: z.ZodError): Record<string, string> => {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) fields[issue.path.join(".")] ??= issue.message;
  return fields;
};
